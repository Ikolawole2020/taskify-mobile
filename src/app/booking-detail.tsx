import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import {
  Colors,
  formatPrice,
  formatDate,
  Spacing,
  Radius,
  statusColors,
  chatStatus,
  paymentStatusLabels,
} from '../constants/theme';
import { useAuth } from '../lib/auth';

export default function BookingDetailScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const { user } = useAuth();
  const isCustomer = !!(booking && user && String(booking.customer) === String(user.id));
  const [paymentStatus, setPaymentStatus] = useState<string>('PENDING');
  const [paying, setPaying] = useState(false);
  const [paymentModal, setPaymentModal] = useState<{
    open: boolean;
    bookingId: string | null;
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

  // Safe back: deep links / page refreshes have no history to go back to
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(tabs)/home' as any);

  const fetchBooking = async () => {
    try {
      const res = await API.get(`bookings/${id}/`);
      setBooking(res.data);
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to load booking.'));
      goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchBooking();
  }, [id]);

  // Fetch payment/payout status once the booking is loaded
  useEffect(() => {
    if (!booking) return;
    API.get(`payments/status/${id}/`)
      .then((res) => setPaymentStatus(res.data.payment_status || 'PENDING'))
      .catch(() => {});
  }, [booking?.id]);

  const startPayment = async () => {
    setPaying(true);
    try {
      const res = await API.post(`payments/initialize/${id}/`);
      if (res.data?.platform_account) {
        setPaymentModal({
          open: true,
          bookingId: id,
          amount: res.data.amount,
          platformAccount: res.data.platform_account,
          reference: res.data.payment_reference,
          instructions: res.data.instructions,
        });
      }
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Could not start payment.'));
    } finally {
      setPaying(false);
    }
  };

  const handleManualPaymentConfirm = async () => {
    const { bookingId } = paymentModal;
    if (!bookingId) return;
    setPaymentModal({ ...paymentModal, open: false });
    try {
      await API.post(`/payments/confirm-manual/${bookingId}/`);
      Alert.alert('Success', 'Payment submitted for admin verification!');
      // Refresh booking and payment status
      const res = await API.get(`bookings/${bookingId}/`);
      setBooking(res.data);
      const check = await API.get(`payments/status/${bookingId}/`);
      setPaymentStatus(check.data.payment_status);
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to submit payment confirmation.'));
    }
  };

  const doAction = (
    action: string,
    successMsg: string,
    prompt?: { title: string; message: string; confirmLabel: string }
  ) => {
    const run = async () => {
      setActing(true);
      try {
        await API.post(`bookings/${id}/${action}/`);
        Alert.alert('Success', successMsg);
        fetchBooking();
      } catch (error: any) {
        Alert.alert('Error', getApiErrorMessage(error, `Failed to ${action} booking.`));
      } finally {
        setActing(false);
      }
    };
    if (prompt) {
      Alert.alert(prompt.title, prompt.message, [
        { text: 'Go Back', style: 'cancel' },
        { text: prompt.confirmLabel, style: 'destructive', onPress: run },
      ]);
    } else {
      run();
    }
  };

  if (loading || !booking) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.blue} />
      </View>
    );
  }

  const statusColors: Record<string, string> = {
    PENDING: Colors.amber,
    ACCEPTED: Colors.blueLight,
    IN_PROGRESS: Colors.cyan,
    COMPLETED: Colors.emerald,
    CANCELLED: Colors.textMuted,
    DISPUTED: Colors.rose,
  };
  const statusColor = statusColors[booking.status] || Colors.textSecondary;

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity style={styles.backBtn} onPress={() => goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
          <Text style={styles.backText}>Booking #{booking.id}</Text>
        </TouchableOpacity>

        <View style={[styles.statusBanner, { borderColor: `${statusColor}44`, backgroundColor: `${statusColor}14` }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {booking.status.replace('_', ' ')}
          </Text>
          {isCustomer && (
            <Text style={[styles.paymentChip, { color: paymentStatus === 'CONFIRMED' ? Colors.emerald : Colors.amber }]}>
              {paymentStatus === 'CONFIRMED' ? '● Payment Confirmed' : '● Payment Pending'}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{booking.title || booking.service?.title}</Text>
          {booking.description ? (
            <Text style={styles.description}>{booking.description}</Text>
          ) : null}

          <View style={styles.row}>
            <Ionicons name="calendar-outline" size={16} color={Colors.blueLight} />
            <Text style={styles.rowText}>
              {formatDate(booking.scheduled_date)} at {booking.scheduled_time}
            </Text>
          </View>
          <View style={styles.row}>
            <Ionicons name="location-outline" size={16} color={Colors.blueLight} />
            <Text style={styles.rowText}>
              {booking.address}, {booking.city}
            </Text>
          </View>
          <View style={styles.row}>
            <Ionicons name="person-outline" size={16} color={Colors.blueLight} />
            <Text style={styles.rowText}>
              Provider: @{booking.provider?.user?.username || '—'}
              {booking.provider?.is_verified ? ' ✓' : ''}
            </Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>TOTAL PRICE</Text>
            <Text style={styles.priceValue}>{formatPrice(booking.price)}</Text>
          </View>
        </View>

        {booking.customer_note ? (
          <View style={styles.card}>
            <Text style={styles.noteTitle}>YOUR NOTE</Text>
            <Text style={styles.noteText}>{booking.customer_note}</Text>
          </View>
        ) : null}
        {booking.provider_note ? (
          <View style={styles.card}>
            <Text style={styles.noteTitle}>PROVIDER NOTE</Text>
            <Text style={styles.noteText}>{booking.provider_note}</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          {/* Customer: Pay Now */}
          {isCustomer && paymentStatus !== 'CONFIRMED' && booking.status !== 'CANCELLED' && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: actionButtonStyles.accept.background }]}
              disabled={paying}
              onPress={startPayment}
            >
              {paying ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="card-outline" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>
                    Pay Now — {formatPrice(booking.price)}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {/* Customer: Confirm Completion (releases escrow) */}
          {isCustomer && booking.status === 'AWAITING_CONFIRMATION' && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: actionButtonStyles.complete.background }]}
              disabled={acting}
              onPress={() => doAction('confirm-completion', 'Completion confirmed. The provider has been paid.')}
            >
              {acting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-done-outline" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>Confirm Completion — Release Payment</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {/* Open Chat - locked until payment confirmed, locked again after completion */}
          {booking.chat_room && (
            <View style={styles.lockNoteBox}>
              <View style={styles.chatStatusWrapper}>
                {paymentStatus === 'CONFIRMED' && (
                  <>
                    <Ionicons name="chatbubble-ellipses-outline" size={13} color={Colors.primary} />
                    <Text style={{ fontSize: 12, color: Colors.textSecondary, fontStyle: 'italic' }}>
                      Chat unlocked — Payment confirmed
                    </Text>
                  </>
                )}
                {paymentStatus !== 'CONFIRMED' && (
                  <>
                    <Ionicons name="lock-closed" size={13} color={Colors.textMuted} />
                    <Text style={styles.lockNoteText}>
                      Chat unlocks after payment is confirmed
                    </Text>
                  </>
                )}
                {paymentStatus === 'COMPLETED' && (
                  <>
                    <Ionicons name="lock-closed" size={13} color={Colors.rose} />
                    <Text style={{ fontSize: 12, color: Colors.rose, fontStyle: 'italic' }}>
                      Chat locked — Job completed
                    </Text>
                  </>
                )}
              </View>
            </View>
          )}

          {['PENDING', 'ACCEPTED'].includes(booking.status) && (
            <TouchableOpacity
              style={[styles.actionBtnOutline, { borderColor: Colors.amber }]}
              disabled={acting}
              onPress={() =>
                doAction('cancel', 'Booking cancelled.', {
                  title: 'Cancel Booking',
                  message: 'Are you sure you want to cancel this booking?',
                  confirmLabel: 'Yes, Cancel',
                })
              }
            >
              {acting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="close-circle-outline" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>Cancel Booking</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {booking.status === 'IN_PROGRESS' && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: actionButtonStyles.complete.background }]}
              disabled={acting}
              onPress={() => doAction('complete', 'Mark completion. Provider will be paid after confirmation.', undefined)}
            >
              {acting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-done-outline" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>Mark as Complete</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {!['CANCELLED', 'DISPUTED'].includes(booking.status) && (
            <TouchableOpacity
              style={[styles.actionBtnOutline, { borderColor: Colors.amber }]}
              disabled={acting}
              onPress={() =>
                doAction('dispute', 'Dispute opened. Our team will review it.', {
                  title: 'Report an Issue',
                  message: 'This flags the booking for review by our team. Continue?',
                  confirmLabel: 'Open Dispute',
                })
              }
            >
              <Ionicons name="warning-outline" size={16} color={Colors.amber} />
              <Text style={[styles.actionBtnText, { color: Colors.amber }]}>Report an Issue</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
      {/* Payment Modal */}
      <PaymentModal
        open={paymentModal.open}
        onClose={() => setPaymentModal({ ...paymentModal, open: false })}
        onConfirm={handleManualPaymentConfirm}
        amount={paymentModal.amount}
        loading={paying}
        platformAccount={paymentModal.platformAccount}
        reference={paymentModal.reference}
        instructions={paymentModal.instructions}
      />
    </View>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: { flex: 1 },
    center: { alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: 20, paddingTop: 60, paddingBottom: 40 },
    backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
    backText: { color: Colors.text, fontSize: 17, fontWeight: '700' },
    statusBanner: {
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: 'center',
      marginBottom: 16,
    },
    statusText: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
    paymentChip: { fontSize: 11, fontWeight: '700', marginTop: 4, letterSpacing: 0.3 },
    card: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      padding: 16,
      marginBottom: 14,
    },
    cardTitle: { fontSize: 18, fontWeight: '800', color: Colors.text, marginBottom: 6 },
    description: { fontSize: 13, lineHeight: 19, color: Colors.textSecondary, marginBottom: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
    rowText: { flex: 1, fontSize: 13, color: Colors.text },
    priceRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: Colors.borderLight,
      marginTop: 14,
      paddingTop: 12,
    },
    priceLabel: { fontSize: 11, letterSpacing: 0.5, color: Colors.textMuted },
    priceValue: { fontSize: 20, fontWeight: '800', color: Colors.emerald },
    noteTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, color: Colors.textMuted, marginBottom: 6 },
    noteText: { fontSize: 13, lineHeight: 18, color: Colors.textSecondary },
    actions: { gap: 10, marginTop: 4 },
    actionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 12,
      paddingVertical: 14,
      ...actionButtonStyles.accept,
    },
    lockNoteBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      marginTop: 4,
    },
    lockNoteText: { fontSize: 12, color: Colors.textMuted, fontStyle: 'italic' },
    actionBtnOutline: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 12,
      paddingVertical: 14,
      borderWidth: 1,
      backgroundColor: 'transparent',
    },
    actionBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
      padding: 16,
    },
    modalContent: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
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
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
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
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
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
      borderBottomColor: Colors.border,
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
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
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
      backgroundColor: Colors.emerald,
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