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
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import API from '../../lib/api';
import { useAuth } from '../../lib/auth';
import {
  Colors,
  formatCoordinates,
  formatPrice,
  getDistanceKm,
  chatStatus,
} from '../../constants/theme';

export default function CustomerLocationScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [bookingId] = useRouter().getParam('id') ? useRouter().getParam('id') : {};
  const [providerLocation, setProviderLocation] = useState({
    latitude: 0,
    longitude: 0,
    accuracy: 0,
    timestamp: new Date(),
  });
  const [isTracking, setIsTracking] = useState(false);
  const [distance, setDistance] = useState('—');
  const [updates, setUpdates] = useState<any[]>([]);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'unknown'>(
    'unknown'
  );
  const locationListener = useRef<any>(null);
  const watchId = useRef<number | null>(null);

  const fetchBookingData = async () => {
    if (!bookingId) {
      Alert.alert('Error', 'No booking ID provided');
      router.replace('/(tabs)/bookings');
      return;
    }

    try {
      const bookingRes = await API.get(`bookings/${bookingId}/`);
      const booking = bookingRes.data;

      // Get provider location updates
      const updatesRes = await API.get(
        `provider-location/current/?booking_id=${bookingId}`
      );
      setUpdates(updatesRes.data || []);

      if (booking.provider_locations && booking.provider_locations.length > 0) {
        const latest = booking.provider_locations[0];
        setProviderLocation({
          latitude: Number(latest.latitude),
          longitude: Number(latest.longitude),
          accuracy: latest.accuracy || 0,
          timestamp: new Date(latest.created_at),
        });
      }

      // Calculate distance if we have provider location
      if (
        providerLocation.latitude !== 0 &&
        providerLocation.longitude !== 0
      ) {
        const userPos = await getUserCurrentLocation();
        if (userPos) {
          const dist = getDistanceKm(
            userPos.latitude,
            userPos.longitude,
            providerLocation.latitude,
            providerLocation.longitude
          );
          setDistance(`${Math.round(dist)} km away`);
        }
      }
    } catch (err: any) {
      console.warn('Error fetching customer location data:', err);
    }
  };

  // Get user's current location
  const getUserCurrentLocation = async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const { status: fullStatus } = await Location.requestForegroundPermissionsAsync();
        if (fullStatus !== 'granted') {
          Alert.alert(
            'Location Permission Required',
            'You need to enable location tracking to see the provider\'s live location.'
          );
          return null;
        }
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: 'high',
        timeout: 10000,
      });

      return {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      };
    } catch (err) {
      console.warn('Error getting user location:', err);
      return null;
    }
  };

  // Start live tracking
  const startLiveTracking = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const { status: fullStatus } = await Location.requestForegroundPermissionsAsync();
        if (fullStatus !== 'granted') {
          Alert.alert(
            'Location Permission Denied',
            'Cannot track location without permission. Please enable it in settings.'
          );
          return;
        }
      }

      setIsTracking(true);

      // Set up real-time location watching
      watchId.current = Location.watchPositionAsync(
        {
          accuracy: 'high',
          timeInterval: 3000, // 3 seconds
          distanceInterval: 5, // 5 meters
        },
        (location: Location.LocationObject) => {
          setProviderLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            timestamp: new Date(),
          });

          // Calculate distance
          if (location.coords.latitude !== undefined) {
            getUserCurrentLocation().then((userPos) => {
              if (userPos) {
                const dist = getDistanceKm(
                  userPos.latitude,
                  userPos.longitude,
                  location.coords.latitude,
                  location.coords.longitude
                );
                setDistance(`${Math.round(dist)} km away`);
              }
            });
          }
        }
      );

      // Also fetch initial data
      fetchBookingData();
    } catch (err: any) {
      console.warn('Error starting live tracking:', err);
      Alert.alert('Error', err.message || 'Could not start location tracking');
    }
  };

  // Stop tracking
  const stopTracking = async () => {
    setIsTracking(false);
    if (watchId.current !== null) {
      Location.removeWatch(watchId.current);
      watchId.current = null;
    }
    try {
      await API.post(`provider-location/stop/`, { booking_id: bookingId });
    } catch (err) {
      console.warn('Error stopping tracking:', err);
    }
  };

  useEffect(() => {
    fetchBookingData();
  }, [bookingId]);

  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        Location.removeWatch(watchId.current);
        watchId.current = null;
      }
    };
  }, []);

  if (!bookingId) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>No booking ID provided</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.replace('/(tabs)/bookings')}>
          <Text style={styles.retryText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (locationPermission === 'denied' || locationPermission === 'denied') {
    return (
      <SafeAreaView style={styles.permissionDenied}>
        <Text style={styles.permissionText}>
          Location tracking is disabled. Enable it to track the provider's live location.
        </Text>
        <TouchableOpacity style={styles.enableButton} onPress={startLiveTracking}>
          <Text style={styles.enableButtonText}>Enable Location</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={Colors.textSecondary} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Provider Location Tracking
        </Text>
      </View>

      {/* Tracking Status */}
      <View style={styles.trackingStatus}>
        <Text style={styles.statusText}>
          {isTracking ? '🟢 Live Tracking' : '📍 Location Paused'}
        </Text>
        <TouchableOpacity
          style={styles.toggleButton}
          onPress={isTracking ? stopTracking : startLiveTracking}
        >
          {isTracking ? (
            <Ionicons name='pause-outline' size={16} color={Colors.rose} />
          ) : (
            <Ionicons name='play-outline' size={16} color={Colors.primary} />
          )}
          <Text style={styles.toggleText}>
            {isTracking ? 'Stop Tracking' : 'Start Tracking'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Provider Current Location */}
      <View style={styles.providerLocationCard}>
        <Text style={styles.cardTitle}>Provider's Current Location</Text>
        <View style={styles.coordinatesBox}>
          <Text style={styles.coordinatesLabel}>Lat/Lng</Text>
          <Text style={styles.coordinatesValue}>
            {formatCoordinates(
              providerLocation.latitude,
              providerLocation.longitude
            )}
          </Text>
        </View>
        <View style={styles.accuracyBox}>
          <Text style={styles.accuracyLabel}>Accuracy</Text>
          <Text style={styles.accuracyValue}>
            {providerLocation.accuracy > 0
              ? `${providerLocation.accuracy.toFixed(1)} m`
              : '—'}
          </Text>
        </View>
        <Text style={styles.distanceFromProvider}>
          {distance}
        </Text>
      </View>

      {/* Location Updates History */}
      {updates.length > 0 && (
        <View style={styles.updatesSection}>
          <Text style={styles.updatesTitle}>Recent Updates ({updates.length})</Text>
          <FlatList
            data={updates}
            keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
            renderItem={({ item }: any) => (
              <View style={styles.updateRow}>
                <Text style={styles.updateTime}>
                  {new Date(item.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}}
                </Text>
                <Text style={styles.updateCoords}>
                  {formatCoordinates(Number(item.latitude), Number(item.longitude))}
                </Text>
                <Text style={styles.updateAccuracy}>
                  {item.accuracy > 0 ? `${item.accuracy.toFixed(1)} m` : 'GPS'}
                </Text>
              </View>
            )}
            contentContainerStyle={styles.updatesContent}
          />
        </View>
      )}

      {/* Map placeholder */}
      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapText}>
          Live map would display provider's location{' '}
          {isTracking ? '(tracking active)' : '(updates from API)'}
        </Text>
      </View>

      {/* Instructions */}
      <View style={styles.instructionsSection}>
        <Text style={styles.instructionsTitle}>How It Works</Text>
        <Text style={styles.instructionsText}>
          The provider's location is updated automatically when a booking is
          {" "}
          <Text style={styles.instructionsTextStrong}>IN_PROGRESS</Text>._
          Updates are sent every few seconds via background location services.
          {" "}
          This screen shows your current distance and recent location history.
        </Text>
      </View>
    </SafeAreaView>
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
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderColor: Colors.border,
      backgroundColor: Colors.surface,
    },
    backButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: Colors.surfaceDark,
    },
    backText: {
      color: Colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: Colors.text,
    },

    trackingStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginHorizontal: 20,
      marginVertical: 12,
    },
    statusText: {
      color: isTracking ? Colors.emerald : Colors.primary,
      fontSize: 14,
      fontWeight: '600',
    },
    toggleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      padding: 8,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 20,
    },
    toggleText: {
      color: Colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },

    providerLocationCard: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 20,
      padding: 24,
      marginHorizontal: 20,
      marginTop: 12,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: 12,
    },
    coordinatesBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 12,
    },
    coordinatesLabel: {
      color: Colors.textMuted,
      fontSize: 12,
    },
    coordinatesValue: {
      color: Colors.text,
      fontFamily: 'monospace',
      fontSize: 14,
    },
    accuracyBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      padding: 8,
      backgroundColor: Colors.surfaceDark,
      borderRadius: 12,
    },
    accuracyLabel: {
      color: Colors.textMuted,
      fontSize: 11,
    },
    accuracyValue: {
      color: Colors.text,
      fontFamily: 'monospace',
      fontSize: 13,
    },
    distanceFromProvider: {
      color: Colors.textSecondary,
      fontSize: 14,
      marginTop: 8,
      fontStyle: 'italic',
    },

    updatesSection: {
      marginHorizontal: 20,
      marginTop: 16,
    },
    updatesTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.text,
      marginBottom: 8,
    },
    updatesContent: {
      gap: 8,
    },
    updateRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: Colors.surfaceDark,
      borderRadius: 12,
    },
    updateTime: {
      color: Colors.textMuted,
      fontSize: 11,
    },
    updateCoords: {
      color: Colors.text,
      fontFamily: 'monospace',
      fontSize: 12,
      flex: 1,
    },
    updateAccuracy: {
      color: Colors.textMuted,
      fontSize: 11,

    },

    mapPlaceholder: {
      height: 250,
      backgroundColor: Colors.surfaceDark,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: 20,
      marginTop: 16,
    },
    mapText: {
      color: Colors.textMuted,
      fontSize: 14,
      textAlign: 'center',
    },

    instructionsSection: {
      padding: 20,
      backgroundColor: Colors.surface,
      borderTopWidth: 1,
      borderColor: Colors.border,
      marginHorizontal: 20,
      marginTop: 20,
    },
    instructionsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.text,
      marginBottom: 8,
    },
    instructionsText: {
      color: Colors.textSecondary,
      fontSize: 13,
      lineHeight: 20,
    },
    instructionsTextStrong: {
      color: Colors.primary,
      fontWeight: '600',
    },

    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    errorText: {
      color: Colors.textMuted,
      fontSize: 16,
    },
    retryButton: {
      marginTop: 16,
      backgroundColor: Colors.primary,
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 10,
    },
    retryText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: '600',
    },
    permissionDenied: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 40,
    },
    permissionText: {
      color: Colors.textMuted,
      fontSize: 16,
      textAlign: 'center',
      marginBottom: 16,
    },
    enableButton: {
      backgroundColor: Colors.primary,
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 10,
    },
    enableButtonText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: '600',
    },
  });