import React, { useEffect, useState } from 'react';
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
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo/router';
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
  chatStatus,
  paymentStatusLabels,
} from '../constants/theme';

export default function BookingDetailScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const { user } = useAuth();
  const isCustomer = !!(
    booking &&
    user &&
    String(booking.customer) === String(user.id)
  );
  const isProvider = !!(
    booking &&
    user &&
    String(booking.provider) === String(user.id)
  );

  const fetchBooking = useEffect(() => {
    // In production: API.get(`/bookings/${id}/`)
    const mockBooking = {
      id: id || '1',
      status: 'PENDING',
      service_title: 'Plumbing Repair',
      service_description: 'Professional plumbing repair services',
      price: 3500,
      scheduled_date: '2025-01-20',
      scheduled_time: '09:00',
      address: '15 Adeola Street, Victoria Island, Lagos',
      customer: {
        id: 'c1',
        username: 'john_osu',
        full_name: 'John Osu',
      },
      provider: {
        id: 'p1',
        username: 'adekunle_plumbs',
        full_name: 'Adekunle Ade',
        profile_picture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
      },
      customer_is_paid: false,
      provider_is_paid: false,
      booking_is_paid: false,
      booking_chat_allowed: false,
      messages: [],
    };
    setBooking(mockBooking);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchBooking();
  }, []);

  const canChat = booking?.booking_is_paid || booking?.provider_is_paid || false;
  const chatAllowed = booking?.booking_chat_allowed ?? canChat;

  const sendMessage = async (content: string) => {
    if (!chatAllowed) {
      Alert.alert('Chat Locked', 'Chat is only available after payment is confirmed for this booking.');
      return;
    }
    setActing(true);
    try {
      const msgRes = await API.post('messages/', {
        booking: booking.id,
        content,
        sender: user?.id,
        receiver: isCustomer ? booking.provider.id : booking.customer.id,
      });
      const updated = { ...booking, messages: [...(booking.messages || []), { id: msgRes.data.id, content, sender: user?.id, created_at: new Date() }] };
      setBooking(updated);
      setActing(false);
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error));
      setActing(false);
    }
  };

  const handlePayCustomer = async () => {
    if (booking?.customer_is_paid) return;
    setActing(true);
    try {
      const res = await API.post('payments/', {
        booking: booking.id,
        amount: booking.price,
        type: 'customer',
        payment_method: 'card',
      });
      const updated = { ...booking, customer_is_paid: true, booking_is_paid: true };
      setBooking(updated);
      Alert.alert('Payment Successful', 'Customer payment confirmed. Chat is now unlocked.');
    } catch (error: any) {
      Alert.alert('Payment Failed', getApiErrorMessage(error));
    } finally {
      setActing(false);
    }
  };

  const handlePayProvider = async () => {
    if (booking?.provider_is_paid) return;
    setActing(true);
    try {
      const res = await API.post('payments/', {
        booking: booking.id,
        amount: booking.price,
        type: 'provider',
        payment_method: 'card',
      });
      const updated = { ...booking, provider_is_paid: true, booking_is_paid: true };
      setBooking(updated);
      Alert.alert('Payment Successful', 'Provider payment confirmed. Chat is now unlocked.');
    } catch (error: any) {
      Alert.alert('Payment Failed', getApiErrorMessage(error));
    } finally {
      setActing(false);
    }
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
          <Ionicons name="alert-circle" size={40} color={Colors.rose} />
          <Text style={styles.errorText}>Booking not found</Text>
          <Text style={styles.errorSubtext}>The requested booking could not be loaded.</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/dashboard' as any)} style={styles.errorBtn}>
            <Text style={styles.errorBtnText}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Booking Header */ 
        <View style={styles.header}>
          <View style={styles.statusBadge} color={statusColors[booking.status] || Colors.textMuted}>
            {booking.status}
          </View>
          <Text style={styles.headerTitle}>{booking.service_title || 'Service Booking'}</Text>
        </View>

        {/* Booking Info */ 
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Customer</Text>
            <Text style={styles.infoValue}>{booking.customer?.full_name || booking.customer?.username || 'Unknown'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Provider</Text>
            <Text style={styles.infoValue}>{booking.provider?.full_name || booking.provider?.username || 'Unknown'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Amount</Text>
            <Text style={styles.infoValue} color={Colors.primary}>
              {formatPrice(booking.price)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Scheduled Date</Text>
            <Text style={styles.infoValue}>{booking.scheduled_date ? new Date(booking.scheduled_date).toLocaleDateString() : 'Not set'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Scheduled Time</Text>
            <Text style={styles.infoValue}>{booking.scheduled_time || 'Not set'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Address</Text>
            <Text style={styles.infoValue}>{booking.address || 'Not specified'}</Text>
          </View>
        </View>

        {/* Payment Section */ 
        {isCustomer && (
          <View style={styles.paymentSection}>
            <Text style={styles.paymentLabel}>Payment Status</Text>
            <View style={styles.paymentStatus}>
              {booking.customer_is_paid ? (
                <View style={styles.paidChip}>
                  <Ionicons name="checkmark-done" size={12} color={Colors.emerald} /> Paid
                </View>
              ) : (
                <TouchableOpacity onPress={handlePayCustomer} style={styles.payBtn}>
                  <Text style={styles.payBtnText}>Pay {formatPrice(booking.price)}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}}

        {isProvider && (
          <View style={styles.paymentSection}>
            <Text style={styles.paymentLabel}>Payment Status</Text>
            <View style={styles.paymentStatus}>
              {booking.provider_is_paid ? (
                <View style={styles.paidChip}>
                  <Ionicons name="checkmark-done" size={12} color={Colors.emerald} /> Paid
                </View>
              ) : (
                <TouchableOpacity onPress={handlePayProvider} style={styles.payBtn}>
                  <Text style={styles.payBtnText}>Pay {formatPrice(booking.price)}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}}

        {/* Chat Section */ 
        <View style={styles.chatSection}>
          <Text style={styles.chatTitle}>Chat</Text>
          <View style={styles.chatSubTitle}>
            {booking_chat_allowed ? 'Messages unlocked — payment confirmed' : 'Messages locked — payment required'}
          </View>
          <View style={styles.chatAvailable} status={chatStatus[booking.booking_chat_allowed ? 'allowed' : 'locked']}>
            {chatAllowed ? (
              <View style={styles.chatMessages}>
                {booking.messages?.map((msg: any, i: number) => (
                  <View key={i} style={styles.messageBubble}>
                    <Text style={styles.messageText}>
                      {msg.sender === user?.id ? 'Me' : msg.sender === booking.provider.id ? 'Provider' : 'Customer'}: {msg.content}
                    </Text>
                    <Text style={styles.messageTime}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                ))}
                {booking.messages.length === 0 && (
                  <Text style={styles.emptyMessage}>Start the conversation…</Text>
                )}
              </View>
            ) : (
              <View style={styles.chatLocked}>
                <Ionicons name="lock" size={24} color={Colors.rose} />
                <Text style={styles.chatLockedText}>Chat locked</Text>
                <Text style={styles.chatLockedSub}>
                  Payment required before chatting.{(booking.customer_is_paid || booking.provider_is_paid) && ' (Click to pay)'}
                </Text>
              </View>
            )}
          </View>
          {chatAllowed && (
            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                placeholder="Type a message..."
                value={newMessage || ''}
                onChangeText={setNewMessage}
                autoCapitalize="sentences"
              />
              <TouchableOpacity onPress={() => sendMessage(newMessage || '')} style={styles.chatSendBtn}>
                <Ionicons name="send" size={18} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          )}</View>

        {/* Actions */ 
        <View style={styles.actionBar}>
          {isCustomer && !booking.customer_is_paid && (
            <TouchableOpacity onPress={handlePayCustomer} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>Pay Now</Text>
            </TouchableOpacity>
          )}
          {isProvider && !booking.provider_is_paid && (
            <TouchableOpacity onPress={handlePayProvider} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>Pay Provider</Text>
            </TouchableOpacity>
          )}
          {!isCustomer && !isProvider && (
            <TouchableOpacity style={styles.disabledBtn}>
              <Text style={styles.disabledBtnText}>Booking Completed</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  statusBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  infoLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  paymentSection: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  paymentLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
    display: 'block',
  },
  paymentStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  paidChip: {
    backgroundColor: `rgba(${Math.floor(16)}, ${Math.floor(185)}, ${Math.floor(129)}, 0.2)`,
    borderColor: `rgba(${Math.floor(16)}, ${Math.floor(185)}, ${Math.floor(129)}, 0.5)`,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  payBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    marginTop: 6,
    alignItems: 'center',
  },
  payBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  chatSection: {
    marginBottom: Spacing.xl,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  chatSubTitle: {
    fontSize: 10,
    color: Colors.textMuted,
    marginBottom: 10,
  },
  chatAvailable: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginTop: 6,
  },
  chatLocked: {
    backgroundColor: `rgba(${Mathfloor(239)}, ${Math.floor(68)}, ${Math.floor(68)}, 0.1)`,
    borderColor: `rgba(${Math.floor(239)}, ${Math.floor(68)}, ${Math.floor(68)}, 0.3)`,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginTop: 6,
  },
  chatLockedText: {
    color: Colors.rose,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  chatLockedSub: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  chatMessages: {
    flex: 1,
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  messageBubble: {
    backgroundColor: Colors.primary,
    color: '#ffffff',
    padding: Spacing.md,
    borderRadius: Radius.md,
    maxWidth: '80%',
    alignSelf: 'flex-end',
  },
  messageTime: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
  },
  emptyMessage: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
  chatInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  chatInput: {
    flex: 1,
    height: 48,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    color: Colors.text,
    backgroundColor: Colors.background,
  },
  chatSendBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBar: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xl,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  disabledBtn: {
    backgroundColor: Colors.border,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  disabledBtnText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  errorBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: Colors.rose,
    marginBottom: 4,
  },
  errorSubtext: {
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  errorBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: Radius.md,
  },
  errorBtnText: {
    color: '#ffffff',
    fontSize: 12,
  },
});")