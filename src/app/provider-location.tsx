import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Colors, formatCoordinates, Spacing, Radius } from '../constants/theme';

function firstParam(value: any): string {
  if (Array.isArray(value)) return String(value[0] ?? '');
  return value == null ? '' : String(value);
}

export default function ProviderLocationScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user } = useAuth();
  const bookingId = firstParam(useLocalSearchParams().id);
  const [booking, setBooking] = useState<any>(null);
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy?: number } | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watchRef = useRef<any>(null);

  const fetchBooking = useCallback(async () => {
    if (!bookingId) {
      setError('No booking ID provided.');
      setLoading(false);
      return;
    }
    try {
      const res = await API.get(`bookings/${bookingId}/`);
      setBooking(res.data || null);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Could not load booking details.'));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    fetchBooking();
    return () => {
      if (watchRef.current?.remove) watchRef.current.remove();
    };
  }, [fetchBooking]);

  const pushLocation = useCallback(async (coords: { latitude: number; longitude: number; accuracy?: number }) => {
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
      setError(getApiErrorMessage(err, 'Failed to update location.'));
    }
  }, [bookingId]);

  const startSharing = async () => {
    setBusy(true);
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
        accuracy: current.coords.accuracy ?? undefined,
      };
      await pushLocation(coords);
      setIsSharing(true);
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 5000 },
        (next) =>
          pushLocation({
            latitude: next.coords.latitude,
            longitude: next.coords.longitude,
            accuracy: next.coords.accuracy ?? undefined,
          })
      );
    } catch (err: any) {
      const msg = getApiErrorMessage(err, 'Could not start location sharing.');
      setError(msg);
      if (Platform.OS !== 'web') Alert.alert('Location', msg);
    } finally {
      setBusy(false);
    }
  };

  const stopSharing = async () => {
    setBusy(true);
    try {
      if (watchRef.current?.remove) watchRef.current.remove();
      watchRef.current = null;
      await API.post('provider-location/stop/', { booking_id: bookingId });
      setIsSharing(false);
      setLocation(null);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to stop location sharing.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Share Live Location</Text>
        <Text style={styles.subtitle}>
          Let your customer follow your progress while the job is in progress.
        </Text>

        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={18} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Booking</Text>
              <InfoRow label="ID" value={`#${booking?.id || bookingId}`} />
              <InfoRow label="Service" value={booking?.title || booking?.service?.title || 'N/A'} />
              <InfoRow label="Status" value={String(booking?.status || '').replace(/_/g, ' ')} />
              <InfoRow label="Address" value={booking?.address || 'N/A'} />
            </View>

            <View style={styles.card}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, isSharing && styles.statusDotActive]} />
                <Text style={styles.statusText}>
                  {isSharing ? 'Sharing live location' : 'Not sharing'}
                </Text>
              </View>

              {location && (
                <>
                  <Text style={styles.coords}>
                    {formatCoordinates(location.latitude, location.longitude)}
                  </Text>
                  {!!location.accuracy && (
                    <InfoRow label="Accuracy" value={`±${Math.round(location.accuracy)} m`} />
                  )}
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() =>
                      Linking.openURL(`https://www.google.com/maps?q=${location.latitude},${location.longitude}`)
                    }
                  >
                    <Text style={styles.secondaryBtnText}>Open in Maps</Text>
                  </TouchableOpacity>
                </>
              )}

              {user?.role !== 'PROVIDER' ? (
                <Text style={styles.subtitle}>Only the assigned provider can share location.</Text>
              ) : String(booking?.status || '').toUpperCase() !== 'IN_PROGRESS' && !isSharing ? (
                <Text style={styles.subtitle}>
                  Location sharing is available while the job is in progress.
                </Text>
              ) : isSharing ? (
                <TouchableOpacity disabled={busy} style={[styles.btn, styles.stopBtn]} onPress={stopSharing}>
                  <Text style={styles.btnText}>{busy ? 'Stopping...' : 'Stop Sharing Location'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity disabled={busy} style={[styles.btn, styles.startBtn]} onPress={startSharing}>
                  <Text style={styles.btnText}>{busy ? 'Starting...' : 'Start Sharing Location'}</Text>
                </TouchableOpacity>
              )}
            </View>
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
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  infoLabel: { color: Colors.textMuted, fontSize: 12 },
  infoValue: { color: Colors.text, fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.textMuted },
  statusDotActive: { backgroundColor: Colors.success },
  statusText: { color: Colors.textSecondary, fontSize: 13 },
  coords: { color: Colors.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  btn: { borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  startBtn: { backgroundColor: Colors.success },
  stopBtn: { backgroundColor: Colors.error },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingVertical: 10, alignItems: 'center', marginTop: 10 },
  secondaryBtnText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.error, marginBottom: Spacing.md },
  errorText: { color: Colors.error, fontSize: 12, flex: 1 },
});
