import React, { useEffect, useState, useRef } from 'react';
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
  const [newMessage, setNewMessage] = useState('');
  const { user } = useAuth();
  const isCustomer = !!(
    booking &&
    user &&
    String(booking.customer?.id || booking.customer) === String(user.id)
  );
  const isProvider = !!(
    booking &&
    user &&
    String(booking.provider?.user?.id || booking.provider) === String(user.id)
  );

  const handleProviderAction = async (action: string) => {
    setActing(true);
    try {
      await API.post(`bookings/${id}/${action}/`);
      Alert.alert('Success', `Booking ${action}ed successfully!`);
      fetchBooking();
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, `Failed to ${action} booking`));
    } finally {
      setActing(false);
    }
  };

  const fetchBooking = useEffect(() => {
    API.get(`/bookings/${id}/`)
      .then((res) => {
        setBooking(res.data || null);
      })
      .catch((error) => {
        console.error('Error fetching booking:', error);
        setBooking(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchBooking();
  }, []);

  const canChat = booking?.booking_is_paid || booking?.provider_is_paid || false;
  const chatAllowed = booking?.booking_chat_allowed ?? booking?.status === 'IN_PROGRESS' ? true : canChat;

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
        {/* Booking Header */}
        <View style={styles.header}>
          <View style={styles.statusBadge} color={statusColors[booking.status] || Colors.textMuted}>
            {booking.status}
          </View>
          <Text style={styles.headerTitle}>{booking.service_title || 'Service Booking'}</Text>
        </View>

        {/* Booking Info */}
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

        {/* Payment Section */}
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

        {/* Chat Section */}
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
        </View>

        {/* Location Section - shown for IN_PROGRESS bookings */}
        {booking.status === 'IN_PROGRESS' && (
          <View style={styles.locationSection}>
            <Text style={styles.locationTitle}>Provider Location</Text>
            {isProvider && (
              <ProviderLocationSharing bookingId={id} />
            )}
            {isCustomer && (
              <CustomerLocationViewing bookingId={id} />
            )}
          </View>
        )}

        {/* Actions */}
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

        {/* Actions */}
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

const ProviderLocationSharing = ({ bookingId }: { bookingId: string }) => {
  const [sharing, setSharing] = useState(false);
  const [location, setLocation] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const watchIdRef = useRef<any>(null);

  const startSharing = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const pos = await new Promise<any>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };

      await updateLocation(coords);
      setLocation(coords);
      setSharing(true);

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          updateLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        (err) => {
          console.error('Geolocation watch error:', err);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5000,
        }
      );
    } catch (err) {
      setError('Failed to get location. Please enable location access.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateLocation = async (coords: any) => {
    try {
      await API.post('/provider-location/update/', {
        booking_id: bookingId,
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        is_sharing: true,
      });
      setLocation(coords);
    } catch (err) {
      console.error('Failed to update location:', err);
    }
  };

  const stopSharing = async () => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    try {
      await API.post('/provider-location/stop/', {
        booking_id: bookingId,
      });
    } catch (err) {
      console.error('Failed to stop sharing:', err);
    }

    setSharing(false);
    setLocation(null);
  };

  return (
    <View style={styles.locationCard}>
      <Text style={styles.locationTitle}>Live Location Sharing</Text>

      {error && (
        <View style={{ marginBottom: Spacing.md, padding: 8, backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: Radius.md }}>
          <Text style={{ color: Colors.rose, fontSize: 13 }}>{error}</Text>
        </View>
      )}

      {sharing ? (
        <View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Latitude:</Text>
            <Text style={styles.locationValue}>{location?.latitude?.toFixed(6)}</Text>
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Longitude:</Text>
            <Text style={styles.locationValue}>{location?.longitude?.toFixed(6)}</Text>
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Accuracy:</Text>
            <Text style={styles.locationValue}>±{Math.round(location?.accuracy || 0)}m</Text>
          </View>
          <TouchableOpacity
            onPress={stopSharing}
            disabled={loading}
            style={[styles.locationBtn, styles.locationBtnDanger]}
          >
            <Text style={styles.locationBtnText}>Stop Sharing Location</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          onPress={startSharing}
          disabled={loading}
          style={[styles.locationBtn, styles.locationBtnPrimary]}
        >
          <Text style={styles.locationBtnText}>{loading ? 'Starting...' : 'Start Sharing Location'}</Text>
        </TouchableOpacity>
      )
    </View>
  );
};

const CustomerLocationViewing = ({ bookingId }: { bookingId: string }) => {
  const [location, setLocation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<any>(null);

  const fetchLocation = async () => {
    try {
      const res = await API.get(`/provider-location/current/?booking_id=${bookingId}`);
      if (res.data?.location) {
        setLocation(res.data.location);
        setError(null);
      } else {
        setLocation(null);
        setError(res.data?.message || 'Provider is not currently sharing location.');
      }
    } catch (err) {
      console.error('Failed to fetch location:', err);
      setError('Failed to load provider location.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocation();
    intervalRef.current = setInterval(fetchLocation, 10000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [bookingId]);

  if (loading && !location) {
    return (
      <View style={styles.locationCard}>
        <Text style={styles.locationTitle}>Provider Location</Text>
        <Text style={{ color: Colors.textMuted, fontSize: 13 }}>Loading provider location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.locationCard}>
      <Text style={styles.locationTitle}>Provider Live Location</Text>

      {error && !location && (
        <Text style={{ color: Colors.amber, fontSize: 13 }}>{error}</Text>
      )}

      {location && (
        <View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Latitude:</Text>
            <Text style={styles.locationValue}>{location.latitude?.toFixed(6)}</Text>
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>Longitude:</Text>
            <Text style={styles.locationValue}>{location.longitude?.toFixed(6)}</Text>
          </View>
          {location.accuracy && (
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>Accuracy:</Text>
              <Text style={styles.locationValue}>±{Math.round(location.accuracy)}m</Text>
            </View>
          )}
          {location.updated_at && (
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>Last Updated:</Text>
              <Text style={styles.locationValue}>{new Date(location.updated_at).toLocaleTimeString()}</Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() => Linking.openURL(`https://www.google.com/maps?q=${location.latitude},${location.longitude}`)}
            style={[styles.locationBtn, styles.locationBtnSecondary]}
          >
            <Text style={styles.locationBtnText}>Open in Google Maps</Text>
          </TouchableOpacity>
        </View>
      )
    </View>
  );
};
");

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
  locationCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  locationTitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    color: Colors.textSecondary,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  locationLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  locationValue: {
    fontSize: 13,
    color: Colors.text,
    fontFamily: 'monospace',
  },
  locationBtn: {
    marginTop: Spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  locationBtnPrimary: {
    backgroundColor: Colors.emerald,
  },
  locationBtnSecondary: {
    backgroundColor: Colors.primary,
  },
  locationBtnDanger: {
    backgroundColor: Colors.rose,
  },
  locationBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
});" + "\n\n// Provider Location Sharing Component\nconst ProviderLocationSharing = ({ bookingId }: { bookingId: string }) => {\n  const [sharing, setSharing] = useState(false);\n  const [location, setLocation] = useState<any>(null);\n  const [error, setError] = useState<string | null>(null);\n  const [loading, setLoading] = useState(false);\n  const watchIdRef = useRef<any>(null);\n\n  const startSharing = async () => {\n    if (!navigator.geolocation) {\n      setError('Geolocation is not supported');\n      return;\n    }\n\n    setLoading(true);\n    setError(null);\n\n    try {\n      const pos = await new Promise<any>((resolve, reject) => {\n        navigator.geolocation.getCurrentPosition(resolve, reject, {\n          enableHighAccuracy: true,\n          timeout: 10000,\n          maximumAge: 0,\n        });\n      });\n\n      const coords = {\n        latitude: pos.coords.latitude,\n        longitude: pos.coords.longitude,\n        accuracy: pos.coords.accuracy,\n      };\n\n      await updateLocation(coords);\n      setLocation(coords);\n      setSharing(true);\n\n      watchIdRef.current = navigator.geolocation.watchPosition(\n        (pos) => {\n          updateLocation({\n            latitude: pos.coords.latitude,\n            longitude: pos.coords.longitude,\n            accuracy: pos.coords.accuracy,\n          });\n        },\n        (err) => {\n          console.error('Geolocation watch error:', err);\n        },\n        {\n          enableHighAccuracy: true,\n          timeout: 10000,\n          maximumAge: 5000,\n        }\n      );\n    } catch (err) {\n      setError('Failed to get location. Please enable location access.');\n      console.error(err);\n    } finally {\n      setLoading(false);\n    }\n  };\n\n  const updateLocation = async (coords: any) => {\n    try {\n      await API.post('/provider-location/update/', {\n        booking_id: bookingId,\n        latitude: coords.latitude,\n        longitude: coords.longitude,\n        accuracy: coords.accuracy,\n        is_sharing: true,\n      });\n      setLocation(coords);\n    } catch (err) {\n      console.error('Failed to update location:', err);\n    }\n  };\n\n  const stopSharing = async () => {\n    if (watchIdRef.current) {\n      navigator.geolocation.clearWatch(watchIdRef.current);\n      watchIdRef.current = null;\n    }\n\n    try {\n      await API.post('/provider-location/stop/', {\n        booking_id: bookingId,\n      });\n    } catch (err) {\n      console.error('Failed to stop sharing:', err);\n    }\n\n    setSharing(false);\n    setLocation(null);\n  };\n\n  return (\n    <View style={styles.locationCard}>\n      <Text style={styles.locationTitle}>Live Location Sharing</Text>\n\n      {error && (\n        <View style={{ marginBottom: Spacing.md, padding: 8, backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: Radius.md }}>\n          <Text style={{ color: Colors.rose, fontSize: 13 }}>{error}</Text>\n        </View>\n      )}\n\n      {sharing ? (\n        <View>\n          <View style={styles.locationRow}>\n            <Text style={styles.locationLabel}>Latitude:</Text>\n            <Text style={styles.locationValue}>{location?.latitude?.toFixed(6)}</Text>\n          </View>\n          <View style={styles.locationRow}>\n            <Text style={styles.locationLabel}>Longitude:</Text>\n            <Text style={styles.locationValue}>{location?.longitude?.toFixed(6)}</Text>\n          </View>\n          <View style={styles.locationRow}>\n            <Text style={styles.locationLabel}>Accuracy:</Text>\n            <Text style={styles.locationValue}>±{Math.round(location?.accuracy || 0)}m</Text>\n          </View>\n          <TouchableOpacity\n            onPress={stopSharing}\n            disabled={loading}\n            style={[styles.locationBtn, styles.locationBtnDanger]}\n          >\n            <Text style={styles.locationBtnText}>Stop Sharing Location</Text>\n          </TouchableOpacity>\n        </View>\n      ) : (\n        <TouchableOpacity\n          onPress={startSharing}\n          disabled={loading}\n          style={[styles.locationBtn, styles.locationBtnPrimary]}\n        >\n          <Text style={styles.locationBtnText}>{loading ? 'Starting...' : 'Start Sharing Location'}</Text>\n        </TouchableOpacity>\n      )\n    </View>\n  );\n};\n\n// Customer Location Viewing Component\nconst CustomerLocationViewing = ({ bookingId }: { bookingId: string }) => {\n  const [location, setLocation] = useState<any>(null);\n  const [loading, setLoading] = useState(true);\n  const [error, setError] = useState<string | null>(null);\n  const intervalRef = useRef<any>(null);\n\n  const fetchLocation = async () => {\n    try {\n      const res = await API.get(`/provider-location/current/?booking_id=${bookingId}`);\n      if (res.data?.location) {\n        setLocation(res.data.location);\n        setError(null);\n      } else {\n        setLocation(null);\n        setError(res.data?.message || 'Provider is not currently sharing location.');\n      }\n    } catch (err) {\n      console.error('Failed to fetch location:', err);\n      setError('Failed to load provider location.');\n    } finally {\n      setLoading(false);\n    }\n  };\n\n  useEffect(() => {\n    fetchLocation();\n    intervalRef.current = setInterval(fetchLocation, 10000);\n    return () => {\n      if (intervalRef.current) clearInterval(intervalRef.current);\n    };\n  }, [bookingId]);\n\n  if (loading && !location) {\n    return (\n      <View style={styles.locationCard}>\n        <Text style={styles.locationTitle}>Provider Location</Text>\n        <Text style={{ color: Colors.textMuted, fontSize: 13 }}>Loading provider location...</Text>\n      </View>\n    );\n  }\n\n  return (\n    <View style={styles.locationCard}>\n      <Text style={styles.locationTitle}>Provider Live Location</Text>\n\n      {error && !location && (\n        <Text style={{ color: Colors.amber, fontSize: 13 }}>{error}</Text>\n      )}\n\n      {location && (\n        <View>\n          <View style={styles.locationRow}>\n            <Text style={styles.locationLabel}>Latitude:</Text>\n            <Text style={styles.locationValue}>{location.latitude?.toFixed(6)}</Text>\n          </View>\n          <View style={styles.locationRow}>\n            <Text style={styles.locationLabel}>Longitude:</Text>\n            <Text style={styles.locationValue}>{location.longitude?.toFixed(6)}</Text>\n          </View>\n          {location.accuracy && (\n            <View style={styles.locationRow}>\n              <Text style={styles.locationLabel}>Accuracy:</Text>\n              <Text style={styles.locationValue}>±{Math.round(location.accuracy)}m</Text>\n            </View>\n          )}\n          {location.updated_at && (\n            <View style={styles.locationRow}>\n              <Text style={styles.locationLabel}>Last Updated:</Text>\n              <Text style={styles.locationValue}>{new Date(location.updated_at).toLocaleTimeString()}</Text>\n            </View>\n          )}\n          <TouchableOpacity\n            onPress={() => Linking.openURL(`https://www.google.com/maps?q=${location.latitude},${location.longitude}`)}\n            style={[styles.locationBtn, styles.locationBtnSecondary]}\n          >\n            <Text style={styles.locationBtnText}>Open in Google Maps</Text>\n          </TouchableOpacity>\n        </View>\n      )\n    </View>\n  );\n};")