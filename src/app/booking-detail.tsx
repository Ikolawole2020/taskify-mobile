import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  RefreshControl,
  Linking,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import {
  Colors,
  formatPrice,
  formatDate,
  Spacing,
  Radius,
  statusColors,
} from '../constants/theme';

function firstParam(value: any): string {
  if (Array.isArray(value)) return String(value[0] ?? '');
  return value == null ? '' : String(value);
}

export default function BookingDetailScreen() {
  const styles = getStyles();
  const router = useRouter();
  const params = useLocalSearchParams();
  const id = firstParam(params.id);
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [acting, setActing] = useState(false);
  const { user } = useAuth();

  const fetchBooking = useCallback(async (showLoading = true) => {
    if (!id) {
      setLoading(false);
      return;
    }
    if (showLoading) setLoading(true);
    try {
      const res = await API.get(`bookings/${id}/`);
      setBooking(res.data || null);
    } catch (error: any) {
      console.warn('Error fetching booking:', error);
      setBooking(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  const customerId = booking?.customer?.id ?? booking?.customer;
  const providerUserId = booking?.provider?.user?.id ?? booking?.provider?.user;
  const isCustomer = !!(booking && user && String(customerId) === String(user.id));
  const isProvider = !!(
    booking &&
    user &&
    user.role === 'PROVIDER' &&
    (String(providerUserId) === String(user.id) || String(booking.provider?.id) === String(user.id))
  );
  const status = String(booking?.status || '').toUpperCase();
  // Chat is always open (no payment gating). Keep backend fields for reference only.
  const chatAllowed = true;

  const confirmAction = (title: string, message: string, onConfirm: () => void) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    } else {
      Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: onConfirm },
      ]);
    }
  };

  const handleAction = async (action: string, endpoint?: string, successMsg?: string) => {
    if (acting || !booking) return;
    setActing(true);
    try {
      const url = endpoint || `bookings/${booking.id}/${action}/`;
      await API.post(url);
      if (Platform.OS !== 'web') {
        Alert.alert('Success', successMsg || `Booking ${action} completed.`);
      }
      await fetchBooking(false);
    } catch (error: any) {
      const message = getApiErrorMessage(error, `Failed to ${action.replace('-', ' ')} booking.`);
      if (Platform.OS !== 'web') Alert.alert('Error', message);
      else window.alert(message);
    } finally {
      setActing(false);
    }
  };

  const handlePay = async () => {
    if (acting || !booking) return;
    setActing(true);
    try {
      await API.post(`payments/initialize/${booking.id}/`).catch(() => {});
      await API.post(`payments/confirm-manual/${booking.id}/`);
      if (Platform.OS !== 'web') {
        Alert.alert('Payment Submitted', 'Your payment is recorded and will be confirmed shortly. Chat unlocks once confirmed.');
      }
      await fetchBooking(false);
    } catch (error: any) {
      const message = getApiErrorMessage(error, 'Payment failed. Please try again.');
      if (Platform.OS !== 'web') Alert.alert('Payment Failed', message);
      else window.alert(message);
    } finally {
      setActing(false);
    }
  };

  const handleCancel = () => {
    confirmAction('Cancel Booking', 'Are you sure you want to cancel this booking?', () =>
      handleAction('cancel', undefined, 'Booking cancelled.')
    );
  };

  const openChat = () => {
    const roomId = booking?.chat_room_id || booking?.chat_room;
    if (!roomId) {
      Alert.alert('Chat unavailable', 'A chat room has not been created for this booking yet.');
      return;
    }
    router.push({
      pathname: '/chat',
      params: {
        roomId: String(roomId),
        bookingId: String(booking.id),
        bookingTitle: String(booking.title || booking.service?.title || 'Booking Chat'),
      },
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading booking details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={40} color={Colors.error} />
          <Text style={styles.errorText}>Booking not found</Text>
          <Text style={styles.errorSubtext}>The requested booking could not be loaded.</Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/bookings' as any)}
            style={styles.errorBtn}
          >
            <Text style={styles.errorBtnText}>Back to Bookings</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const paymentConfirmed = String(booking.payment_status || '').toUpperCase() === 'CONFIRMED';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchBooking(false); }} />}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.statusBadge, { borderColor: (statusColors as Record<string, string>)[status] || Colors.textMuted }]}>
            <Text style={[styles.statusBadgeText, { color: (statusColors as Record<string, string>)[status] || Colors.textMuted }]}>
              {status || 'UNKNOWN'}
            </Text>
          </View>
          <Text style={styles.headerTitle}>{booking.service?.title || booking.title || 'Service Booking'}</Text>
          <Text style={styles.headerSub}>Booking #{booking.id}</Text>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <InfoRow label="Customer" value={booking.customer?.full_name || booking.customer?.username || 'N/A'} />
          <InfoRow label="Provider" value={booking.provider?.user?.username || booking.provider?.business_name || 'N/A'} />
          <InfoRow label="Amount" value={formatPrice(booking.price)} highlight />
          <InfoRow label="Scheduled" value={`${formatDate(booking.scheduled_date) || 'Not set'} ${booking.scheduled_time || ''}`.trim()} />
          <InfoRow label="Address" value={booking.address || 'Not specified'} />
          <InfoRow label="City" value={booking.city || 'Not specified'} />
          {!!booking.description && <InfoRow label="Description" value={booking.description} />}
        </View>

        {/* Payment Section */}
        {isCustomer && status !== 'COMPLETED' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment</Text>
            {paymentConfirmed ? (
              <View style={styles.paidChip}>
                <Ionicons name="checkmark-done" size={16} color={Colors.success} />
                <Text style={styles.paidChipText}>Payment confirmed</Text>
              </View>
            ) : (
              <>
                <Text style={styles.mutedText}>
                  Status: {String(booking.payment_status || 'UNPAID').replace(/_/g, ' ')}
                </Text>
                <TouchableOpacity disabled={acting} onPress={handlePay} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>
                    {acting ? 'Processing...' : `Pay ${formatPrice(booking.price)}`}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Provider Actions */}
        {isProvider && status === 'PENDING' && (
          <View style={styles.actionRow}>
            <TouchableOpacity disabled={acting} onPress={() => handleAction('accept')} style={[styles.actionBtn, { backgroundColor: Colors.success }]}>
              <Text style={styles.actionBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity disabled={acting} onPress={() => handleAction('reject')} style={[styles.actionBtn, { backgroundColor: Colors.error }]}>
              <Text style={styles.actionBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}
        {isProvider && status === 'ACCEPTED' && (
          <TouchableOpacity disabled={acting} onPress={() => handleAction('start')} style={[styles.actionBtn, { backgroundColor: Colors.info }]}>
            <Text style={styles.actionBtnText}>Start Job</Text>
          </TouchableOpacity>
        )}
        {(isProvider && (status === 'ACCEPTED' || status === 'IN_PROGRESS')) && (
          <TouchableOpacity disabled={acting} onPress={() => handleAction('complete')} style={[styles.actionBtn, { backgroundColor: Colors.primary }]}>
            <Text style={styles.actionBtnText}>Mark Complete</Text>
          </TouchableOpacity>
        )}
        {isCustomer && (status === 'AWAITING_CONFIRMATION' || status === 'IN_PROGRESS') && (
          <TouchableOpacity
            disabled={acting}
            onPress={() => handleAction('confirm-completion', `payments/confirm-completion/${booking.id}/`, 'Completion confirmed!')}
            style={[styles.actionBtn, { backgroundColor: Colors.success }]}
          >
            <Text style={styles.actionBtnText}>Confirm Completion</Text>
          </TouchableOpacity>
        )}
        {isCustomer && !['COMPLETED', 'CANCELLED'].includes(status) && (
          <TouchableOpacity disabled={acting} onPress={handleCancel} style={[styles.actionBtn, { backgroundColor: Colors.error }]}>
            <Text style={styles.actionBtnText}>Cancel Booking</Text>
          </TouchableOpacity>
        )}
        {(isCustomer || isProvider) && ['ACCEPTED', 'IN_PROGRESS'].includes(status) && (
          <TouchableOpacity disabled={acting} onPress={() => handleAction('dispute')} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Open Dispute</Text>
          </TouchableOpacity>
        )}

        {/* Live Location */}
        {status === 'IN_PROGRESS' && isProvider && (
          <ProviderLocationSharing bookingId={booking.id} />
        )}
        {status === 'IN_PROGRESS' && isCustomer && (
          <CustomerLocationViewing bookingId={booking.id} />
        )}

        {/* Caution Banner - Always visible */}
        <View style={styles.cautionBanner}>
          <Text style={styles.cautionIcon}>⚠️</Text>
          <View style={styles.cautionTextContainer}>
            <Text style={styles.cautionTitle}>Stay safe on Taskifyer</Text>
            <Text style={styles.cautionBody}>
              Never pay or communicate outside the platform. We don't support off-platform transactions. If someone asks you to pay directly, report them immediately.
            </Text>
          </View>
        </View>

        {/* Chat */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Chat</Text>
          <TouchableOpacity
            onPress={openChat}
            style={styles.chatBtn}
          >
            <Ionicons name="chatbubbles" size={18} color="#fff" />
            <Text style={styles.chatBtnText}>
              Open Chat
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  const styles = getStyles();
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, highlight && styles.infoValueHighlight]}>{value}</Text>
    </View>
  );
}

function ProviderLocationSharing({ bookingId }: { bookingId: number | string }) {
  const styles = getStyles();
  const [sharing, setSharing] = useState(false);
  const [location, setLocation] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watchRef = useRef<any>(null);

  const pushLocation = useCallback(async (coords: any) => {
    try {
      await API.post('provider-location/update/', {
        booking_id: bookingId,
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        is_sharing: true,
      });
      setLocation(coords);
      setError(null);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to share location.'));
    }
  }, [bookingId]);

  useEffect(() => {
    return () => {
      if (watchRef.current?.remove) watchRef.current.remove();
    };
  }, []);

  const startSharing = async () => {
    setLoading(true);
    setError(null);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setError('Location permission is required to share your location.');
        return;
      }
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const coords = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        accuracy: current.coords.accuracy,
      };
      await pushLocation(coords);
      setSharing(true);
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 5000 },
        (next) => pushLocation({
          latitude: next.coords.latitude,
          longitude: next.coords.longitude,
          accuracy: next.coords.accuracy,
        })
      );
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Could not start location sharing.'));
    } finally {
      setLoading(false);
    }
  };

  const stopSharing = async () => {
    setLoading(true);
    try {
      if (watchRef.current?.remove) watchRef.current.remove();
      watchRef.current = null;
      await API.post('provider-location/stop/', { booking_id: bookingId });
      setSharing(false);
      setLocation(null);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to stop location sharing.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Live Location Sharing</Text>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
      {sharing && location ? (
        <>
          <Text style={styles.mutedText}>
            Lat {Number(location.latitude).toFixed(6)} · Lng {Number(location.longitude).toFixed(6)}
          </Text>
          <TouchableOpacity disabled={loading} onPress={stopSharing} style={[styles.actionBtn, { backgroundColor: Colors.error }]}>
            <Text style={styles.actionBtnText}>Stop Sharing Location</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity disabled={loading} onPress={startSharing} style={[styles.actionBtn, { backgroundColor: Colors.success }]}>
          <Text style={styles.actionBtnText}>{loading ? 'Starting...' : 'Start Sharing Location'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function CustomerLocationViewing({ bookingId }: { bookingId: number | string }) {
  const styles = getStyles();
  const [location, setLocation] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchLocation = useCallback(async () => {
    try {
      const res = await API.get(`provider-location/current/?booking_id=${bookingId}`);
      if (res.data?.location) {
        setLocation(res.data.location);
        setError(null);
      } else {
        setLocation(null);
        setError(res.data?.message || 'Provider is not currently sharing location.');
      }
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to load provider location.'));
    }
  }, [bookingId]);

  useEffect(() => {
    fetchLocation();
    const interval = setInterval(fetchLocation, 10000);
    return () => clearInterval(interval);
  }, [fetchLocation]);

  const lat = location ? Number(location.latitude) : null;
  const lng = location ? Number(location.longitude) : null;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Provider Live Location</Text>
      {location && lat !== null && lng !== null ? (
        <>
          <Text style={styles.mutedText}>Lat {lat.toFixed(6)} · Lng {lng.toFixed(6)}</Text>
          <TouchableOpacity
            onPress={() => Linking.openURL(`https://www.google.com/maps?q=${lat},${lng}`)}
            style={[styles.actionBtn, { backgroundColor: Colors.info }]}
          >
            <Text style={styles.actionBtnText}>Open in Maps</Text>
          </TouchableOpacity>
        </>
      ) : (
        <Text style={styles.mutedText}>{error || 'Waiting for provider to share location...'}</Text>
      )}
    </View>
  );
}

const getStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: Colors.textSecondary, fontSize: 13 },
  errorBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  errorText: { color: Colors.error, fontSize: 14, marginTop: 8 },
  errorSubtext: { color: Colors.textSecondary, fontSize: 12, marginTop: 4, textAlign: 'center' },
  errorBtn: { marginTop: 16, backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: Radius.md },
  errorBtnText: { color: '#fff', fontWeight: '700' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.lg },
  backBtnText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  header: { marginBottom: Spacing.lg },
  statusBadge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
  headerSub: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  infoCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  infoLabel: { fontSize: 12, color: Colors.textMuted, flex: 1 },
  infoValue: { fontSize: 13, color: Colors.text, fontWeight: '600', flex: 2, textAlign: 'right' },
  infoValueHighlight: { color: Colors.success, fontSize: 16 },
  card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg },
  cardTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 10 },
  mutedText: { fontSize: 12, color: Colors.textSecondary, marginBottom: 10 },
  paidChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  paidChipText: { color: Colors.success, fontWeight: '700', fontSize: 13 },
  primaryBtn: { backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  chatBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 12, marginTop: 8 },
  chatBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  cautionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: 10,
    marginBottom: Spacing.lg,
  },
  cautionIcon: { fontSize: 18, marginTop: 2 },
  cautionTextContainer: { flex: 1 },
  cautionTitle: { fontSize: 12, fontWeight: '700', color: '#fbbf24', marginBottom: 2 },
  cautionBody: { fontSize: 11, color: '#fbbf24', lineHeight: 16 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: Spacing.md },
  actionBtn: { borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginBottom: Spacing.md, flex: 1 },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginBottom: Spacing.md },
  secondaryBtnText: { color: Colors.textSecondary, fontWeight: '600', fontSize: 13 },
});
