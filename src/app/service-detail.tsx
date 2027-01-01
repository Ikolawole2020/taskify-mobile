import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  Modal,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import {
  Colors,
  getCategoryIcon,
  getInitials,
  formatPrice,
  Spacing,
  Radius,
} from '../constants/theme';
import RemoteImage from '../components/RemoteImage';
import VerifiedBadge from '../components/VerifiedBadge';
import { DateField, TimeField } from '../components/BookingDateTime';

function firstParam(value: any): string {
  if (Array.isArray(value)) return String(value[0] ?? '');
  return value == null ? '' : String(value);
}

export default function ServiceDetailScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id: idParam } = useLocalSearchParams();
  const id = firstParam(idParam);
  const { user } = useAuth();

  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [formData, setFormData] = useState({
    scheduled_date: '',
    scheduled_time: '',
    address: '',
    city: 'Lagos',
    customer_note: '',
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [processingBooking, setProcessingBooking] = useState<any>(null);
  const [platformAccount, setPlatformAccount] = useState<any>(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [banner, setBanner] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadService = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    try {
      const res = await API.get(`services/${id}/`);
      setService(res.data || null);
    } catch (error: any) {
      console.warn('Error loading service:', error);
      setBanner({ message: getApiErrorMessage(error, 'Failed to load service.'), type: 'error' });
      setService(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadService();
  }, [loadService]);

  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleBooking = async () => {
    if (!service) return;
    const token = await tokenStorage.getAccessToken();
    if (!token) {
      Alert.alert('Login Required', 'Please log in to book a service.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Login', onPress: () => router.push('/login' as any) },
      ]);
      return;
    }

    if (!formData.scheduled_date) {
      setBanner({ message: 'Please select a date.', type: 'error' });
      return;
    }
    if (!formData.scheduled_time) {
      setBanner({ message: 'Please select a time.', type: 'error' });
      return;
    }
    if (!formData.address.trim()) {
      setBanner({ message: 'Please enter an address.', type: 'error' });
      return;
    }

    const providerId = service.provider?.id ?? service.provider_id;
    if (!providerId) {
      setBanner({ message: 'Service provider not found. Please try another service.', type: 'error' });
      return;
    }

    setBookingLoading(true);
    setBanner(null);
    try {
      const payload = {
        service_id: service.id,
        provider_id: providerId,
        title: service.title,
        description: service.description || '',
        scheduled_date: formData.scheduled_date,
        scheduled_time: formData.scheduled_time,
        address: formData.address.trim(),
        city: formData.city || 'Lagos',
        price: service.price,
        customer_note: formData.customer_note || '',
      };
      const bookingRes = await API.post('bookings/', payload);
      const booking = bookingRes.data;
      setProcessingBooking(booking);

      // Initialize payment to fetch platform bank details and reference.
      const payRes = await API.post(`payments/initialize/${booking.id}/`);
      const payData = payRes.data || {};
      setPlatformAccount(payData.platform_account || payData);
      setPaymentReference(payData.payment_reference || payData.reference || `BOOK-${booking.id}`);
      setPaymentAmount(String(payData.amount || service.price));
      setShowPaymentModal(true);
    } catch (error: any) {
      console.warn('Booking error:', error?.response?.data);
      const msg = getApiErrorMessage(error, 'Failed to create booking.');
      setBanner({ message: msg, type: 'error' });
      if (Platform.OS !== 'web') Alert.alert('Booking Failed', msg);
    } finally {
      setBookingLoading(false);
    }
  };

  const confirmPayment = async () => {
    if (!processingBooking?.id) return;
    setBookingLoading(true);
    try {
      await API.post(`payments/confirm-manual/${processingBooking.id}/`);
      setShowPaymentModal(false);
      Alert.alert('Payment Submitted', 'Admin will verify your payment shortly. Chat unlocks once confirmed.', [
        { text: 'OK', onPress: () => router.push('/(tabs)/bookings' as any) },
      ]);
    } catch (error: any) {
      const msg = getApiErrorMessage(error, 'Failed to confirm payment.');
      setBanner({ message: msg, type: 'error' });
      if (Platform.OS !== 'web') Alert.alert('Payment Error', msg);
    } finally {
      setBookingLoading(false);
      setProcessingBooking(null);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading service details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.errorTitle}>Service Not Found</Text>
          <Text style={styles.loadingText}>{banner?.message || 'This service is no longer available.'}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
            <Text style={styles.primaryBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const provider = service.provider;
  const providerUser = provider?.user;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
          <Text style={styles.backBtnText}>Back to Services</Text>
        </TouchableOpacity>

        {banner && (
          <View style={[styles.banner, banner.type === 'error' && styles.bannerError]}>
            <Text style={[styles.bannerText, banner.type === 'error' && styles.bannerTextError]}>
              {banner.message}
            </Text>
          </View>
        )}

        {!!service.image && (
          <RemoteImage
            uri={service.image}
            style={styles.serviceImage}
            fallback={
              <Ionicons name={getCategoryIcon(service.category?.slug) as any || 'construct'} size={48} color={Colors.textMuted} />
            }
          />
        )}

        <View style={styles.card}>
          <View style={styles.categoryChip}>
            <Text style={styles.categoryText}>
              {getCategoryIcon(service.category?.slug)} {service.category?.name || 'General'}
            </Text>
          </View>
          <Text style={styles.title}>{service.title}</Text>
          <Text style={styles.price}>{formatPrice(service.price)}</Text>
          {!!service.description && <Text style={styles.description}>{service.description}</Text>}
          {!!service.duration_hours && (
            <Text style={styles.mutedText}>Duration: {service.duration_hours} hour(s)</Text>
          )}
        </View>

        {provider && (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              provider.id && router.push({ pathname: '/provider-profile' as any, params: { id: String(provider.id) } })
            }
          >
            <View style={styles.providerRow}>
              <RemoteImage
                uri={providerUser?.profile_picture}
                style={styles.avatar}
                fallback={<Text style={styles.avatarText}>{getInitials(providerUser?.username || 'P')}</Text>}
              />
              <View style={{ flex: 1 }}>
                <View style={styles.providerNameRow}>
                  <Text style={styles.providerName}>{providerUser?.username || 'Provider'}</Text>
                  {provider.is_verified && <VerifiedBadge size="small" />}
                </View>
                <Text style={styles.mutedText}>
                  {provider.city || 'Lagos'} · {Number(provider.average_rating || 0).toFixed(1)} ({provider.total_reviews || 0} reviews)
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </View>
          </TouchableOpacity>
        )}

        {/* Booking Form (parity with web /services/[id]) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Book this service</Text>
          <Text style={styles.fieldLabel}>Scheduled date</Text>
          <DateField value={formData.scheduled_date} onChange={(v) => updateField('scheduled_date', v)} />
          <Text style={styles.fieldLabel}>Scheduled time</Text>
          <TimeField value={formData.scheduled_time} onChange={(v) => updateField('scheduled_time', v)} />
          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Where should the provider come?"
            placeholderTextColor={Colors.textMuted}
            value={formData.address}
            onChangeText={(v) => updateField('address', v)}
          />
          <Text style={styles.fieldLabel}>City</Text>
          <TextInput
            style={styles.input}
            placeholder="City"
            placeholderTextColor={Colors.textMuted}
            value={formData.city}
            onChangeText={(v) => updateField('city', v)}
          />
          <Text style={styles.fieldLabel}>Note (optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Any extra details for the provider"
            placeholderTextColor={Colors.textMuted}
            value={formData.customer_note}
            onChangeText={(v) => updateField('customer_note', v)}
            multiline
          />
          <TouchableOpacity disabled={bookingLoading} onPress={handleBooking} style={styles.primaryBtn}>
            {bookingLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Book & Pay {formatPrice(service.price)}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bank Transfer Payment Modal */}
      <Modal visible={showPaymentModal} transparent animationType="slide" onRequestClose={() => setShowPaymentModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowPaymentModal(false)}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Pay via Bank Transfer</Text>
            <Text style={styles.mutedText}>
              Transfer the exact amount below and use the reference so we can match your payment.
            </Text>
            <View style={styles.paymentDetails}>
              <DetailRow label="Bank" value={platformAccount?.bank_name || platformAccount?.bankName || 'Guaranty Trust Bank'} />
              <DetailRow label="Account Name" value={platformAccount?.account_name || platformAccount?.accountName || 'Taskify Platform'} />
              <DetailRow label="Account Number" value={String(platformAccount?.account_number || platformAccount?.accountNumber || '0123456789')} />
              <DetailRow label="Amount" value={formatPrice(paymentAmount || service.price)} highlight />
              <DetailRow label="Reference" value={paymentReference} />
            </View>
            <TouchableOpacity
              disabled={bookingLoading}
              onPress={() => setShowPaymentModal(false)}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity disabled={bookingLoading} onPress={confirmPayment} style={styles.primaryBtn}>
              {bookingLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>I've sent the money</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function DetailRow({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  const styles = getStyles();
  return (
    <View style={styles.detailRow}>
      <Text style={styles.mutedText}>{label}</Text>
      <Text style={[styles.detailValue, highlight && styles.price]}>{value}</Text>
    </View>
  );
}

const getStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  loadingText: { color: Colors.textSecondary, fontSize: 13, marginTop: 10, textAlign: 'center' },
  errorTitle: { color: Colors.text, fontSize: 18, fontWeight: '800', marginTop: 12 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.lg },
  backBtnText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  banner: { padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md },
  bannerError: { borderColor: Colors.error },
  bannerText: { color: Colors.success, fontSize: 13 },
  bannerTextError: { color: Colors.error },
  serviceImage: { width: '100%', height: 220, borderRadius: Radius.lg, marginBottom: Spacing.lg },
  card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg },
  categoryChip: { alignSelf: 'flex-start', backgroundColor: Colors.neutralDark, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  categoryText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text },
  price: { fontSize: 20, fontWeight: '800', color: Colors.success, marginTop: 6 },
  description: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20, marginTop: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: 12 },
  mutedText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarText: { color: Colors.text, fontWeight: '800', fontSize: 16 },
  providerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  providerName: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  fieldLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: Colors.surfaceDark, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 10, color: Colors.text, fontSize: 14 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  primaryBtn: { backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginTop: 10 },
  secondaryBtnText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: Spacing.lg },
  modalCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.xl, borderWidth: 1, borderColor: Colors.border },
  modalClose: { alignSelf: 'flex-end' },
  modalTitle: { color: Colors.text, fontSize: 20, fontWeight: '800', marginBottom: 8 },
  paymentDetails: { backgroundColor: Colors.surfaceDark, borderRadius: Radius.md, padding: Spacing.md, marginTop: 14, marginBottom: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  detailValue: { color: Colors.text, fontSize: 13, fontWeight: '700', flex: 1, textAlign: 'right' },
});
