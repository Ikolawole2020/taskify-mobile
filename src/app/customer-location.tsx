import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import API from '../lib/api';
import { useAuth } from '../lib/auth';
import {
  Colors,
  formatCoordinates,
  formatPrice,
  getDistanceKm,
  statusColors,
  chatStatus,
} from '../constants/theme';

export default function CustomerLocationScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user } = useAuth();
  const [bookingId] = useRouter().getParam('id')
    ? { id: useRouter().getParam('id').toString() }
    : { id: '' };
  const [providerLocation, setProviderLocation] = useState({
    latitude: 0,
    longitude: 0,
    accuracy: 0,
    timestamp: new Date(),
  });
  const [isTracking, setIsTracking] = useState(false);
  const [distance, setDistance] = useState('—');
  const [updates, setUpdates] = useState<any[]>([]);
  const [locationPermission, setLocationPermission] = useState(null);
  const [showPay, setShowPay] = useState(false);
  const [booking, setBooking] = useState<any>(null);

  // Fetch booking details
  useEffect(() => {
    const loadBooking = async () => {
      try {
        const res = await API.get(`bookings/${bookingId.id}/`);
        setBooking(res.data || {});
      } catch (error) {
        console.warn('Error loading booking:', error);
      }
    };
    loadBooking();
  }, [bookingId]);

  // Request location permissions
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status);
      if (status === 'granted') {
        startTracking();
      }
    })();
  }, []);

  const startTracking = useEffect(() => {
    if (!isTracking) {
      const locationSubscription = Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        (location) => {
          setProviderLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            timestamp: new Date(),
          });
          // Calculate distance from user
          if (booking && booking.provider_location) {
            const dist = getDistanceKm(
              location.coords.latitude,
              location.coords.longitude,
              booking.provider_location.latitude,
              booking.provider_location.longitude
            );
            setDistance(dist > 0 ? `${dist.toFixed(1)} km` : '—');
          }
        }
      );
      setIsTracking(true);
      return () => locationSubscription.cancel();
    }
  }, [isTracking, booking]);

  const formatDistance = (d: number) => (d > 0 ? `${d.toFixed(1)} km` : '—');

  const checkChatLock = (): boolean => {
    if (!booking) return true;
    const isPaid =
      booking.booking_is_paid ||
      (booking.customer_is_paid && booking.provider_is_paid);
    return isPaid || !chatStatus.locked;
  };

  const toggleTracking = () => {
    setIsTracking(!isTracking);
  };

  const makePayment = async () => {
    setShowPay(true);
  };

  const handlePay = async () => {
    try {
      await API.post('payments/', {
        booking: bookingId.id,
        amount: booking?.price || 0,
        type: 'customer',
      });
      setShowPay(false);
      Alert.alert('Payment Successful', 'Payment confirmed. Chat is now unlocked.');
    } catch (error: any) {
      Alert.alert('Payment Failed', getApiErrorMessage(error));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Provider Location</Text>
        <Text style={styles.headerSubtitle}>
          {booking?.provider?.username || 'Tracking live'}
        </Text>
      </View>

      {locationPermission === 'denied' ? (
        <View style={styles.permissionDenied}>
          <Ionicons name="warning-outline" size={40} color={Colors.rose} />
          <Text style={styles.permissionTitle}>Location Permission Denied</Text>
          <Text style={styles.permissionSubtitle}>
            Enable location tracking to see provider location on map.
          </Text>
          <TouchableOpacity style={styles.enableBtn} onPress={() => Location.openSettings()}>
            <Text style={styles.enableBtnText}>Enable Location</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.mapArea}>
          {/* Location Display */ 
          <View style={styles.locationCard}>
            <View style={styles.locationHeader}>
              <Text style={styles.locationProvider}>
                {booking?.provider?.username || 'Provider'}
              </Text>
              <Text style={styles.locationCity}>
                {booking?.provider?.city || 'Lagos'}
              </Text>
            </View>

            <View style={styles.locationCoords}>
              <Text style={styles.coordLat}>
                Lat: {providerLocation.latitude.toFixed(4)}
              </Text>
              <Text style={styles.coordLng}>
                Lng: {providerLocation.longitude.toFixed(4)}
              </Text>
            </View>

            <View style={styles.distanceSection}>
              <Text style={styles.distanceLabel}>Distance</Text>
              <Text style={styles.distanceValue}>{distance}</Text>
            </View>

            <View style={styles.locationStatus}>
              {isTracking ? (
                <View style={styles.statusDotActive} />
                <Text style={styles.statusText}>Live Tracking</Text>
              ) : (
                <View style={styles.statusDotInactive} />
                <Text style={styles.statusText}>Stopped</Text>
              )}
            </View>
          </View>

          {/* Provider Info Card */ 
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Provider Details</Text>
            <View style={styles.infoItems}>
              <View style={style.infoItem}>
                <Text style={styles.infoLabel}>Specialization</Text>
                <Text style={styles.infoValue}>
                  {booking?.provider?.specialization || 'General Services'}
                </Text>
              </View>
              <View style={style.infoItem}>
                <Text style={styles.infoLabel}>Experience</Text>
                <Text style={styles.infoValue}>
                  {booking?.provider?.years_experience || 0} years
                </Text>
              </View>
              <View style={style.infoItem}>
                <Text style={styles.infoLabel}>Avg Rating</Text>
                <Text style={styles.infoValue}>
                  {booking?.provider?.average_rating > 0
                    ? Number(booking.provider.average_rating).toFixed(1)
                    : 'New'}
                </Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */ 
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionBtn, checkChatLock() && styles.actionBtnAvailable]}
              onPress={() => makePayment()}
            >
              <Ionicons name="payment" size={16} color={ Colors.primary} />
              <Text style={styles.actionBtnText}>
                {checkChatLock() ? 'Unlock Chat' : 'Pay to Unlock'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn2} onPress={toggleTracking}>
              <Ionicons
                name={isTracking ? 'pause-circle' : 'play-circle'}
                size={16}
                color={isTracking ? Colors.rose : Colors.primary}
              />
              <Text style={styles.actionBtnText2}>
                {isTracking ? 'Pause' : 'Start Tracking'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {showPay && (
        <Modal
          visible={true}
          animationType="fade"
          transparent={true}
          onRequestClose={handlePay}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <Text style={styles.modalTitle}>Confirm Payment</Text>
              <Text style={styles.modalSubtitle}>
                Unlock chat with {booking?.provider?.username || 'provider'}
              </Text>
              <View style={styles.modalFields}>
                <Text style={styles.modalAmount}>
                  {formatPrice(booking?.price || 0)}
                </Text>
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancel} onPress={() => setShowPay(false)}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalPay} onPress={handlePay}>
                  <Text style={styles.modalPayText}>Pay Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const getStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  mapArea: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    margin: Spacing.lg,
  },
  locationCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    margin: Spacing.md,
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  locationProvider: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  locationCity: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  locationCoords: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.md,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  coordLat: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  coordLng: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  distanceSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  distanceLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  distanceValue: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  locationStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDotActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.emerald,
  },
  statusDotInactive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.textMuted,
  },
  statusText: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    margin: Spacing.md,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  infoItems: {
    gap: Spacing.md,
  },
  infoItem: {},
  infoLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 12,
    color: Colors.text,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    margin: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnAvailable: {
    backgroundColor: Colors.emerald,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  actionBtn2: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText2: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  permissionDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  permissionTitle: {
    fontSize: 16,
    color: Colors.rose,
    marginBottom: 4,
  },
  permissionSubtitle: {
    color: Colors.textSecondary,
    marginBottom: 12,
    textAlign: 'center',
  },
  enableBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: Radius.md,
  },
  enableBtnText: {
    color: '#ffffff',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: rgba(0, 0, 0, 0.5),
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 24,
    marginHorizontal: 20,
    marginTop: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  modalFields: {
    marginBottom: 20,
  },
  modalAmount: {
    fontSize: 14,
    color: Colors.primary,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancel: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelText: {
    color: Colors.text,
    fontSize: 11,
  },
  modalPay: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  modalPayText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
});")