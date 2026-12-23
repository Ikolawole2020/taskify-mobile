import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../lib/api';
import {
  Colors,
  getCategoryIcon,
  getInitials,
  formatPrice,
  Spacing,
  Radius,
  statusColors,
  chatStatus,
  paymentStatusLabels,
  actionButtonStyles,
} from '../constants/theme';
import RemoteImage from '../components/RemoteImage';
import VerifiedBadge from '../components/VerifiedBadge';
import { DateField, TimeField } from '../components/BookingDateTime';

export default function ServiceDetailScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [booked, setBooked] = useState(false);
  const [bookedBookingId, setBookedBookingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    scheduled_date: '',
    scheduled_time: '',
    address: '',
    city: 'Lagos',
    customer_note: '',
  });

  const [paymentModal, setPaymentModal] = useState<{
    open: boolean;
    bookingId: number | null;
    amount: number | string;
    platformAccount: any;
    reference: string | null;
    instructions: string | null;
  }>({
    open: false,
    bookingId: null,
    amount: 0,
    platformAccount: null,
    reference: null,
    instructions: null,
  });

  const [paymentStatus, setPaymentStatus] = useState<string>('PENDING');

  useEffect(() => {
    const fetchService = async () => {
      try {
        const res = await API.get(`services/${id}/`);
        setService(res.data);
      } catch (error) {
        console.warn('Error fetching service:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchService();
  }, [id]);

  const handleBooking = async () => {
    const token = await tokenStorage.getAccessToken();
    if (!token) {
      Alert.alert('Login Required', 'Please login to book a service', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Login', onPress: () => router.push('/login') },
      ]);
      return;
    }

    if (!formData.scheduled_date || !formData.scheduled_time || !formData.address) {
      Alert.alert('Missing Information', 'Please fill in the scheduled date, time, and address.');
      return;
    }

    setBookingLoading(true);

    try {
      const res = await API.post('bookings/', {
        provider_id: service.provider?.id,
        service_id: service.id,
        title: service.title,
        description: service.description,
        price: service.price,
        ...formData,
      });
      const bookingId = res.data?.id ?? null;
      setBookedBookingId(bookingId);
      setBooked(true);

      // Show manual payment modal with platform account details
      if (bookingId) {
        try {
          const payRes = await API.post(`payments/initialize/${bookingId}/`);
          if (payRes.data?.platform_account) {
            setPaymentModal({
              open: true,
              bookingId,
              amount: payRes.data.amount,
              platformAccount: payRes.data.platform_account,
              reference: payRes.data.payment_reference,
              instructions: payRes.data.instructions,
            });
            setPaymentStatus('PENDING');
          }
        } catch {
          // Couldn't load payment details - success screen has retry
        }
      }
    } catch (error: any) {
      let msg = getApiErrorMessage(error, 'Failed to create booking. Please try again.');
      if (/provider.*not verified|provider.*verified|valid pk/i.test(msg)) {
        msg = 'This provider is not verified yet. Please try another provider.';
      }
      Alert.alert('Booking Failed', msg);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </View>
    );
  }

  if (!service) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.notFoundBox}>
          <Ionicons name="search-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.notFoundTitle}>Service Not Found</Text>
          <Text style={styles.notFoundSubtitle}>
            The service you are looking for is unavailable or may have been removed.
          </Text>
          <TouchableOpacity style={styles.homeButton} onPress={() => router.replace('/(tabs)/home')}>
            <Text style={styles.homeButtonText}>← Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (booked) {
    return (
      <View style={styles.container}>
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={64} color={Colors.emerald} />
          </View>
          <Text style={styles.successTitle}>Booking Requested! ✅</Text>
          <Text style={styles.successSubtitle}>
            Your booking is confirmed. Now make a bank transfer to the platform account below to activate it.
          </Text>
          {bookedBookingId && (
            <PaymentSuccessView
              bookingId={bookedBookingId}
              setPaymentModal={setPaymentModal}
              onClose={() => router.replace('/(tabs)/bookings')}
            />
          )}
        </View>
      </View>
    );
  }

  const providerUser = service.provider?.user;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Service Details
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Service Info Card */}
        <View style={styles.card}>
          {/* Image Placeholder */}
          <View style={[styles.imageBox, { overflow: 'hidden' }]}>
            <RemoteImage
              uri={service.image}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              fallback={<Text style={{ fontSize: 52 }}>{getCategoryIcon(service.category?.name)}</Text>}
            />
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>{service.category?.name || 'General'}</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title}>{service.title}</Text>

          {/* Provider */}
          {service.provider && (
            <TouchableOpacity
              style={styles.providerRow}
              onPress={() =>
                router.push({
                  pathname: '/provider-profile' as any,
                  params: { id: service.provider.id?.toString() },
                })
              }
            >
              <RemoteImage
                uri={providerUser?.profile_picture}
                style={styles.providerAvatar}
                fallback={
                  <Text style={styles.avatarText}>
                    {getInitials(providerUser?.username || 'P')}
                  </Text>
                }
              />
              <View style={styles.providerInfo}>
                <Text style={styles.providerLabel}>Service Provided By</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.providerName}>
                    {providerUser?.username || 'Artisan'}
                  </Text>
                  {service?.provider?.is_verified && <VerifiedBadge />}
                </View>
              </View>
              <View style={styles.viewProfile}>
                <Text style={styles.viewProfileText}>View Profile</Text>
                <Ionicons name="chevron-forward" size={14} color={Colors.blueLight} />
              </View>
            </TouchableOpacity>
          )}

          {/* Description */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionLabel}>DESCRIPTION</Text>
            <Text style={styles.description}>
              {service.description || 'No detailed description provided for this service.'}
            </Text>
          </View>

          {/* Price & Duration */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Service Fee</Text>
              <Text style={[styles.statValue, { color: Colors.emerald }]}>
                {formatPrice(service.price)}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Est. Duration</Text>
              <Text style={[styles.statValue, { color: Colors.blueLight }]}>
                {service.duration_hours || 1} hr{service.duration_hours > 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Booking Form */}
        <View style={styles.bookingCard}>
          <Text style={styles.bookingTitle}>Book Appointment</Text>
          <Text style={styles.bookingSubtitle}>Select a schedule and provide meeting address</Text>

          {/* Date */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SCHEDULED DATE *</Text>
            <DateField
              value={formData.scheduled_date}
              onChange={(v) => setFormData({ ...formData, scheduled_date: v })}
              placeholder="Select a date"
            />
          </View>

          {/* Time */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SCHEDULED TIME *</Text>
            <TimeField
              value={formData.scheduled_time}
              onChange={(v) => setFormData({ ...formData, scheduled_time: v })}
              placeholder="Select a time"
            />
          </View>

          {/* Address */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SERVICE ADDRESS *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="location-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Enter street address, area, or nearest landmark..."
                placeholderTextColor={Colors.textMuted}
                value={formData.address}
                onChangeText={(val) => setFormData({ ...formData, address: val })}
                multiline
              />
            </View>
          </View>

          {/* City */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>CITY</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="business-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Lagos"
                placeholderTextColor={Colors.textMuted}
                value={formData.city}
                onChangeText={(val) => setFormData({ ...formData, city: val })}
              />
            </View>
          </View>

          {/* Notes */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SPECIAL INSTRUCTIONS (OPTIONAL)</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Any specific tools needed or gate codes..."
                placeholderTextColor={Colors.textMuted}
                value={formData.customer_note}
                onChangeText={(val) => setFormData({ ...formData, customer_note: val })}
                multiline
              />
            </View>
          </View>

          {/* Total */}
          <View style={styles.totalBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>{formatPrice(service.price)}</Text>
            </View>
            <Text style={styles.totalNote}>Payment is handled securely after job completion.</Text>
          </View>

          {/* Book Button */}
          <TouchableOpacity
            style={[styles.bookButton, bookingLoading && styles.bookButtonDisabled]}
            onPress={handleBooking}
            disabled={bookingLoading}
            activeOpacity={0.85}
          >
            {bookingLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.bookButtonText}>Confirm & Request Booking</Text>
                <Ionicons name="calendar" size={18} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
      {/* Payment Modal */}
      <PaymentModal
        open={paymentModal.open}
        onClose={() => setPaymentModal({ ...paymentModal, open: false })}
        onConfirm={async () => {
          const { bookingId } = paymentModal;
          if (!bookingId) return;
          setPaymentModal({ ...paymentModal, open: false });
          try {
            await API.post(`/payments/confirm-manual/${bookingId}/`);
            Alert.alert('Success', 'Payment submitted for admin verification!');
            router.replace('/(tabs)/bookings');
          } catch (error: any) {
            Alert.alert('Error', getApiErrorMessage(error, 'Failed to submit payment confirmation.'));
          }
        }}
        amount={paymentModal.amount}
        loading={false}
        platformAccount={paymentModal.platformAccount}
        reference={paymentModal.reference}
        instructions={paymentModal.instructions}
      />
    </KeyboardAvoidingView>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: Colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: Colors.text,
      flex: 1,
      textAlign: 'center',
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 40,
    },
    centerLoading: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    notFoundBox: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 40,
    },
    notFoundTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: Colors.text,
      marginTop: 12,
    },
    notFoundSubtitle: {
      fontSize: 13,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginTop: 6,
      lineHeight: 18,
    },
    homeButton: {
      backgroundColor: Colors.blue,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: Radius.md,
      marginTop: 16,
    },
    homeButtonText: {
      color: '#ffffff',
      fontWeight: '600',
      fontSize: 13,
    },
    successWrap: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 32,
    },
    successIcon: {
      width: 96,
      height: 96,
      borderRadius: 28,
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(16, 185, 129, 0.3)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 18,
    },
    successTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: Colors.text,
      textAlign: 'center',
    },
    successSubtitle: {
      fontSize: 13,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 24,
      lineHeight: 18,
    },
    successBtn: {
      backgroundColor: Colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 28,
      alignItems: 'center',
    },
    successBtnText: {
      color: '#ffffff',
      fontSize: 15,
      fontWeight: '700',
    },
    successLink: {
      marginTop: 14,
      paddingVertical: 8,
    },
    successLinkText: {
      color: Colors.blueLight,
      fontSize: 13,
      fontWeight: '600',
    },
    card: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      padding: 16,
      marginBottom: 16,
    },
    imageBox: {
      height: 140,
      backgroundColor: 'rgba(30, 41, 59, 0.5)',
      borderRadius: Radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      marginBottom: 14,
    },
    catBadge: {
      position: 'absolute',
      top: 10,
      left: 10,
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: Radius.sm,
    },
    catBadgeText: {
      color: '#ffffff',
      fontSize: 10,
      fontWeight: '600',
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: Colors.text,
      lineHeight: 28,
      marginBottom: 14,
    },
    providerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: Radius.md,
      padding: 12,
      marginBottom: 14,
    },
    providerAvatar: {
      width: 40,
      height: 40,
      borderRadius: Radius.md,
      backgroundColor: Colors.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: 14,
    },
    providerInfo: {
      flex: 1,
      marginLeft: 10,
    },
    providerLabel: {
      fontSize: 10,
      color: Colors.textMuted,
    },
    providerName: {
      fontSize: 14,
      fontWeight: 'bold',
      color: Colors.text,
    },
    viewProfile: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    viewProfileText: {
      fontSize: 11,
      color: Colors.blueLight,
      fontWeight: '600',
    },
    sectionBox: {
      marginBottom: 14,
    },
    sectionLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: Colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    description: {
      fontSize: 13,
      color: Colors.textSecondary,
      lineHeight: 18,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    statBox: {
      flex: 1,
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: Radius.lg,
      padding: 12,
      alignItems: 'center',
    },
    statLabel: {
      fontSize: 10,
      color: Colors.textMuted,
      marginBottom: 4,
    },
    statValue: {
      fontSize: 18,
      fontWeight: '800',
    },
    bookingCard: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      padding: 16,
    },
    bookingTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: Colors.text,
    },
    bookingSubtitle: {
      fontSize: 11,
      color: Colors.textSecondary,
      marginTop: 2,
      marginBottom: 16,
    },
    inputGroup: {
      marginBottom: 14,
    },
    label: {
      fontSize: 10,
      fontWeight: '700',
      color: Colors.textLight,
      marginBottom: 6,
      letterSpacing: 0.5,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.md,
      paddingHorizontal: 12,
      minHeight: 44,
    },
    input: {
      flex: 1,
      paddingHorizontal: 8,
      paddingVertical: 10,
      fontSize: 14,
      color: Colors.text,
    },
    totalBox: {
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: Radius.md,
      padding: 12,
      marginTop: 4,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    totalLabel: {
      fontSize: 12,
      color: Colors.textSecondary,
    },
    totalValue: {
      fontSize: 16,
      fontWeight: '800',
      color: Colors.emerald,
    },
    totalNote: {
      fontSize: 10,
      color: Colors.textMuted,
      marginTop: 4,
    },
    bookButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: actionButtonStyles.accept.background,
      borderRadius: Radius.md,
      paddingVertical: 14,
      marginTop: 16,
      ...actionButtonStyles.accept,
    },

    // Payment success styles
    paymentSuccessBox: {
      alignItems: 'center',
      gap: 16,
      width: '100%',
    },
    paymentInfoBox: {
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: Radius.md,
      padding: 16,
      width: '100%',
    },
    paymentInfoTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: 4,
    },
    paymentInfoText: {
      fontSize: 13,
      color: Colors.textSecondary,
      textAlign: 'center',
    },
    paymentBtn: {
      backgroundColor: Colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      ...actionButtonStyles.info,
    },
    paymentBtnDisabled: {
      opacity: 0.6,
    },
    paymentBtnText: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '700',
    },

    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
      padding: 16,
    },
    modalContent: {
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: 24,
      padding: 24,
      paddingBottom: 32,
      maxHeight: '90%',
    },
    modalHandle: {
      width: 40,
      height: 4,
      backgroundColor: Colors.border,
      borderRadius: 2,
      alignSelf: 'center',
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: Colors.text,
      textAlign: 'center',
      marginBottom: 4,
    },
    modalSubtitle: {
      fontSize: 13,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginBottom: 20,
    },
    modalAmountBox: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      alignItems: 'center',
    },
    modalAmountLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: Colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 4,
    },
    modalAmountValue: {
      fontSize: 28,
      fontWeight: '800',
      color: Colors.emerald,
    },
    modalDetailsBox: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
    },
    modalDetailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
    },
    modalDetailLabel: {
      fontSize: 13,
      color: Colors.textMuted,
    },
    modalDetailValue: {
      fontSize: 13,
      fontWeight: '600',
      color: Colors.text,
    },
    modalReferenceBox: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.borderLight,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
    },
    modalInstructions: {
      fontSize: 11,
      color: Colors.textMuted,
      textAlign: 'center',
      marginBottom: 16,
      lineHeight: 16,
    },
    modalConfirmBtn: {
      backgroundColor: Colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: 'center',
      marginBottom: 12,
    },
    modalConfirmBtnDisabled: {
      opacity: 0.6,
    },
    modalConfirmBtnText: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '700',
    },
    modalCancelBtn: {
      alignItems: 'center',
    },
    modalCancelBtnText: {
      color: Colors.textMuted,
      fontSize: 14,
      fontWeight: '600',
    },
  });
}

// --- Payment Success View ---
function PaymentSuccessView({
  bookingId,
  setPaymentModal,
  onClose,
}: {
  bookingId: number;
  setPaymentModal: React.Dispatch<React.SetStateAction<any>>;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);

  const handleOpenPayment = async () => {
    setLoading(true);
    try {
      const payRes = await API.post(`payments/initialize/${bookingId}/`);
      if (payRes.data?.platform_account) {
        setPaymentModal({
          open: true,
          bookingId,
          amount: payRes.data.amount,
          platformAccount: payRes.data.platform_account,
          reference: payRes.data.payment_reference,
          instructions: payRes.data.instructions,
        });
      }
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Could not load payment details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.paymentSuccessBox}>
      <View style={styles.paymentInfoBox}>
        <Text style={styles.paymentInfoTitle}>Payment Details</Text>
        <Text style={styles.paymentInfoText}>
          Transfer the amount below to the platform account, then tap "I've Paid"
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.paymentBtn, loading && styles.paymentBtnDisabled]}
        onPress={handleOpenPayment}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.paymentBtnText}>View Payment Details</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.paymentLink} onPress={onClose}>
        <Text style={styles.paymentLinkText}>View My Bookings</Text>
      </TouchableOpacity>
    </View>
  );
}

// --- Manual Payment Modal ---
function PaymentModal({
  open,
  onClose,
  onConfirm,
  amount,
  loading = false,
  platformAccount = null,
  reference = null,
  instructions = null,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  amount: number | string;
  loading?: boolean;
  platformAccount?: any;
  reference?: string | null;
  instructions?: string | null;
}) {
  const [bankName, setBankName] = useState('Guaranty Trust Bank');
  const [accountNumber, setAccountNumber] = useState('0123456789');
  const [accountName, setAccountName] = useState('Taskify Platform');

  useEffect(() => {
    if (!open) return;
    if (platformAccount) {
      setBankName(platformAccount.bank_name || 'Guaranty Trust Bank');
      setAccountNumber(platformAccount.account_number || '0123456789');
      setAccountName(platformAccount.account_name || 'Taskify Platform');
    }
  }, [open, platformAccount]);

  if (!open) return null;

  const formatPrice = (n: number | string) => {
    const num = Number(n) || 0;
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <View style={styles.modalOverlay} onStartShouldSetResponder={() => true}>
      <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
        <View style={styles.modalHandle} />
        <Text style={styles.modalTitle}>Make Payment</Text>
        <Text style={styles.modalSubtitle}>Transfer the exact amount to the account below, then confirm.</Text>
        <View style={styles.modalAmountBox}>
          <Text style={styles.modalAmountLabel}>AMOUNT TO PAY</Text>
          <Text style={styles.modalAmountValue}>{formatPrice(amount)}</Text>
        </View>
        <View style={styles.modalDetailsBox}>
          <View style={styles.modalDetailRow}>
            <Text style={styles.modalDetailLabel}>Bank</Text>
            <Text style={styles.modalDetailValue}>{bankName}</Text>
          </View>
          <View style={styles.modalDetailRow}>
            <Text style={styles.modalDetailLabel}>Account Number</Text>
            <Text style={styles.modalDetailValue}>{accountNumber}</Text>
          </View>
          <View style={styles.modalDetailRow}>
            <Text style={styles.modalDetailLabel}>Account Name</Text>
            <Text style={styles.modalDetailValue}>{accountName}</Text>
          </View>
        </View>
        {reference && (
          <View style={styles.modalReferenceBox}>
            <Text style={styles.modalDetailLabel}>Reference</Text>
            <Text style={styles.modalDetailValue}>{reference}</Text>
          </View>
        )}
        {instructions && (
          <Text style={styles.modalInstructions}>{instructions}</Text>
        )}
        <TouchableOpacity
          style={[styles.modalConfirmBtn, loading && styles.modalConfirmBtnDisabled]}
          onPress={onConfirm}
          disabled={loading}
          activeOpacity={0.85}
        >
          <Text style={styles.modalConfirmBtnText}>
            {loading ? 'Submitting...' : 'I Have Sent the Money'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.modalCancelBtn} onPress={onClose} activeOpacity={0.85}>
          <Text style={styles.modalCancelBtnText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}