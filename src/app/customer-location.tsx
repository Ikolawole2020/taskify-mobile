import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  RefreshControl,
  Linking,
  Platform,
} from 'react-native';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import {
  Colors,
  formatCoordinates,
  formatPrice,
  getDistanceKm,
  Spacing,
  Radius,
} from '../constants/theme';

function firstParam(value: any): string {
  if (Array.isArray(value)) return String(value[0] ?? '');
  return value == null ? '' : String(value);
}

export default function CustomerLocationScreen() {
  const styles = getStyles();
  const router = useRouter();
  const paramId = firstParam(useLocalSearchParams().id);
  const [booking, setBooking] = useState<any>(null);
  const [providerLocation, setProviderLocation] = useState<any>(null);
  const [myLocation, setMyLocation] = useState<any>(null);
  const [statusMessage, setStatusMessage] = useState('Loading booking...');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState(false);
  const watchRef = useRef<any>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!paramId) {
      setLoading(false);
      return;
    }
    try {
      if (!silent) setLoading(true);
      const [bookingRes, locRes] = await Promise.all([
        API.get(`bookings/${paramId}/`),
        API.get(`provider-location/current/?booking_id=${paramId}`).catch(() => ({ data: null })),
      ]);
      setBooking(bookingRes.data || null);
      if (locRes.data?.location) {
        setProviderLocation(locRes.data.location);
        setStatusMessage('Provider is sharing live location.');
      } else {
        setProviderLocation(null);
        setStatusMessage(locRes.data?.message || 'Provider is not currently sharing location.');
      }
    } catch (error: any) {
      setStatusMessage(getApiErrorMessage(error, 'Could not load location.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [paramId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll provider location every 10s so updates arrive without a manual refresh.
  useEffect(() => {
    const interval = setInterval(() => loadData(true), 10000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Track customer's own location (read-only) to calculate distance to provider.
  useEffect(() => {
    (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== 'granted') return;
        watchRef.current = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, distanceInterval: 20, timeInterval: 10000 },
          (loc) => setMyLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude })
        );
      } catch {
        // Customer location is optional; provider location still works.
      }
    })();
    return () => {
      if (watchRef.current?.remove) watchRef.current.remove();
    };
  }, []);

  const chatAllowed = !!(
    booking?.can_chat ??
    booking?.booking_chat_allowed ??
    (String(booking?.payment_status || '').toUpperCase() === 'CONFIRMED' &&
      String(booking?.status || '').toUpperCase() !== 'COMPLETED')
  );

  const distanceText =
    providerLocation && myLocation
      ? (() => {
          const km = getDistanceKm(
            myLocation.latitude,
            myLocation.longitude,
            Number(providerLocation.latitude),
            Number(providerLocation.longitude)
          );
          return km > 0 ? `${km.toFixed(1)} km` : 'Less than 0.1 km';
        })()
      : 'Unavailable';

  const handlePay = async () => {
    if (!booking || paying) return;
    setPaying(true);
    try {
      await API.post(`payments/initialize/${booking.id}/`).catch(() => {});
      await API.post(`payments/confirm-manual/${booking.id}/`);
      Alert.alert('Payment Submitted', 'Admin will verify your payment shortly. Chat unlocks once confirmed.');
      await loadData(true);
    } catch (error: any) {
      const message = getApiErrorMessage(error, 'Payment failed.');
      if (Platform.OS !== 'web') Alert.alert('Payment Failed', message);
      else window.alert(message);
    } finally {
      setPaying(false);
    }
  };

  const openChat = () => {
    const roomId = booking?.chat_room_id || booking?.chat_room;
    if (!roomId) {
      Alert.alert('Chat unavailable', 'No chat room exists for this booking yet.');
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(false); }} />}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Provider Location</Text>
        <Text style={styles.subtitle}>
          {booking?.provider?.user?.username || booking?.title || 'Live tracking'}
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, providerLocation && styles.statusDotActive]} />
                <Text style={styles.statusText}>{statusMessage}</Text>
              </View>
              {providerLocation ? (
                <>
                  <Text style={styles.coords}>
                    {formatCoordinates(Number(providerLocation.latitude), Number(providerLocation.longitude))}
                  </Text>
                  <InfoRow label="Distance from you" value={distanceText} />
                  {!!providerLocation.updated_at && (
                    <InfoRow label="Last updated" value={new Date(providerLocation.updated_at).toLocaleTimeString()} />
                  )}
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/maps?q=${Number(providerLocation.latitude)},${Number(providerLocation.longitude)}`
                      )
                    }
                  >
                    <Ionicons name="navigate" size={16} color="#fff" />
                    <Text style={styles.primaryBtnText}>Open in Maps</Text>
                  </TouchableOpacity>
                </>
              ) : null}
            </View>

            {booking && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Booking</Text>
                <InfoRow label="Service" value={booking.title || booking.service?.title || 'N/A'} />
                <InfoRow label="Status" value={String(booking.status || '').replace(/_/g, ' ')} />
                <InfoRow label="Amount" value={formatPrice(booking.price)} />
                <InfoRow label="Address" value={booking.address || 'N/A'} />
              </View>
            )}

            {chatAllowed ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={openChat}>
                <Ionicons name="chatbubbles" size={16} color="#fff" />
                <Text style={styles.primaryBtnText}>Open Chat</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity disabled={paying} style={styles.secondaryBtn} onPress={handlePay}>
                <Text style={styles.secondaryBtnText}>
                  {paying ? 'Processing...' : 'Pay to unlock chat'}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const styles = getStyles();
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const getStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.lg },
  backBtnText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.lg },
  card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg },
  cardTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 10 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.textMuted },
  statusDotActive: { backgroundColor: Colors.success },
  statusText: { color: Colors.textSecondary, fontSize: 13, flex: 1 },
  coords: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  infoLabel: { color: Colors.textMuted, fontSize: 12 },
  infoValue: { color: Colors.text, fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 12, marginTop: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  secondaryBtnText: { color: Colors.text, fontWeight: '700', fontSize: 14 },
});
