import React, { useEffect, useState, useRef } from 'react';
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
  TextInput,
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

export default function ProviderLocationScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user } = useAuth();
  const [bookingId] = useRouter().getParam('id') ? useRouter().getParam('id') : {};
  const [location, setLocation] = useState({ latitude: 0, longitude: 0, accuracy: 0 });
  const [isSharing, setIsSharing] = useState(false);
  const [provider, setProvider] = useState({ name: '—', username: '—', avatar: null });
  const [updates, setUpdates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const locationListener = useRef<any>(null);

  // Check if user is provider
  const isProvider = user?.role === 'PROVIDER';

  // Fetch booking and provider details
  const fetchData = async () => {
    if (!bookingId) {
      setError('No booking ID provided');
      setLoading(false);
      return;
    }

    try {
      const [bookingRes, providerRes] = await Promise.all([
        API.get(`bookings/${bookingId}/`),
        API.get(`providers/profile/`),
      ]);

      setProvider({
        name: providerRes.data?.user?.full_name || providerRes.data?.user?.username || '—',
        username: providerRes.data?.user?.username || '—',
        avatar: providerRes.data?.user?.profile_picture || null,
      });

      const booking = bookingRes.data;
      if (booking.provider_locations && booking.provider_locations.length > 0) {
        const latest = booking.provider_locations[0];
        setLocation({
          latitude: Number(latest.latitude),
          longitude: Number(latest.longitude),
          accuracy: latest.accuracy || 0,
        });
        setIsSharing(latest.is_sharing ?? false);
      }

      // Fetch location updates history
      const updatesRes = await API.get(`provider-location/current/?booking_id=${bookingId}`);
      setUpdates(updatesRes.data || []);
    } catch (err: any) {
      console.warn('Error fetching location data:', err);
      setError('Failed to load location data');
    } finally {
      setLoading(false);
    }
  };

  // Start sharing location (provider only)
  const startSharingLocation = async () => {
    if (!isProvider) {
      Alert.alert('Access Denied', 'Only providers can share location');
      return;
    }

    try {
      // Request foreground location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to share your location');
        return;
      }

      // Get current location
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: 'high',
        timeout: 10000,
      });

      setLocation({
        latitude: currentLocation.coordinate.latitude,
        longitude: currentLocation.coordinate.longitude,
        accuracy: currentLocation.coords.accuracy,
      });
      setIsSharing(true);

      // Save sharing status to booking
      await API.post(`bookings/${bookingId}/share-location/`, { is_sharing: true });

      // Set up background location updates
      startBackgroundLocationUpdates(bookingId);
    } catch (err: any) {
      console.warn('Error starting location sharing:', err);
      setError('Failed to start location sharing');
      Alert.alert('Error', err.message || 'Could not start location sharing');
    }
  };

  // Stop sharing location
  const stopSharingLocation = async () => {
    setIsSharing(false);
    try {
      await API.post(`provider-location/stop/`, { booking_id: bookingId });
      await API.post(`bookings/${bookingId}/share-location/`, { is_sharing: false });
    } catch (err: any) {
      console.warn('Error stopping location sharing:', err);
    }
  };

  // Start background location updates
  const backgroundLocationUpdates = useRef<Location.LocationListener | null>(null);

  const startBackgroundLocationUpdates = async (bookingId: string) => {
    try {
      // Request background location permission
      const { status } = await Location.requestBackgroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Background location permission not granted');
        // Still try with foreground updates
      }

      // Start listening for location changes
      backgroundLocationUpdates.current = Location.addListener(
        'location',
        async (location: Location.LocationObject) => {
          setLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
          });

          // Send location to API
          try {
            await API.post(`provider-location/update/`, {
              booking_id: bookingId,
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              accuracy: location.coords.accuracy,
            });
          } catch (err) {
            console.warn('Failed to send location update:', err);
          }
        }
      );

      // Also set up periodic location task
      Location.watchPositionAsync(
        {
          accuracy: 'high',
          timeInterval: 5000, // 5 seconds
          distanceInterval: 10, // 10 meters
        },
        (location: Location.LocationObject) => {
          setLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
          });
        }
      );

    } catch (err) {
      console.warn('Error setting up background location:', err);
    }
  };

  // Fetch data on mount
  useEffect(() => {
    fetchData();
  }, [bookingId]);

  // Clean up location listener on unmount
  useEffect(() => {
    return () => {
      if (locationListener.current) {
        locationListener.current.remove();
      }
      if (backgroundLocationUpdates.current) {
        backgroundLocationUpdates.current.remove();
      }
      // Stop sharing when component unmounts
      if (isProvider && bookingId) {
        stopSharingLocation();
      }
    };
  }, [isProvider, bookingId]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading location data...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchData}>
          <Text style={styles.retryText}>Retry</Text>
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
          {isProvider ? 'Live Location Sharing' : 'Track Provider'}
        </Text>
        {isProvider && (
          <TouchableOpacity style={styles.shareButton} onPress={startSharingLocation}>
            <Ionicons
              name=isSharing ? 'location-off-outline' : 'location-outline'
              size={20}
              color={isSharing ? Colors.rose : Colors.primary}
            />
            <Text style={styles.shareText}>{isSharing ? 'Stop Sharing' : 'Start Sharing'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Provider Info */}
      {isProvider ? (
        <View style={styles.providerCard}>
          <RemoteImage
            uri={provider.avatar}
            style={styles.providerAvatar}
            fallback={
              <Text style={styles.providerAvatarText}>
                {@{provider.username.charAt(0).toUpperCase()}
              </Text>
            }
          />
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>{provider.username}</Text>
              <Text style={styles.providerRole}>Provider</Text>
            </View>
          </RemoteImage>
          <Text style={styles.sharingStatus}>
            Sharing Status: {isSharing ? '🟢 Live' : '🔴 Paused'}
          </Text>
        </View>
      ) : (
        <View style={styles.providerCard}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <Text style={styles.providerRole}>Provider</Text>
          <Text style={styles.sharingStatus}>
            Sharing Status: {isSharing ? '🟢 Live' : '🔴 Paused'}
          </Text>
        </View>
      )}

      {/* Current Location */}
      <View style={styles.locationCard}>
        <Text style={styles.locationTitle}>Current Location</Text>
        <View style={styles.coordinatesBox}>
          <Text style={styles.coordinatesLabel}>Lat/Lng</Text>
          <Text style={styles.coordinatesValue}>
            {formatCoordinates(location.latitude, location.longitude)}
          </Text>
        </View>
        <View style={styles.accuracyBox}>
          <Text style={styles.accuracyLabel}>Accuracy</Text>
          <Text style={styles.accuracyValue}>
            {location.accuracy > 0 ? `${location.accuracy.toFixed(1)} m` : '—'}
          </Text>
        </View>
        <Text style={styles.distanceText}>
          {isProvider && provider.latitude !== undefined
            ? `Your last update was {updates.length > 0 ? updates.length + ' updates ago' : 'just now'}`
            : ''}
        </Text>
      </View>

      {/* Location Updates History */}
      {updates.length > 0 && (
        <View style={styles.updatesSection}>
          <Text style={styles.updatesTitle}>Location Updates ({updates.length})</Text>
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
                  {formatCoordinates(
                    Number(item.latitude),
                    Number(item.longitude)
                  )}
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

      {/* Map placeholder (could be react-native-maps) */}
      {isProvider && (
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapText}>
            Map view would appear here with provider's live location on
            {" "}
            {isSharing ? 'active sharing' : 'paused'}
          </Text>
        </View>
      )}

      {/* Distance from customer (if provider location known) */}
      {!isProvider && location.latitude !== 0 && location.longitude !== 0 && (
        <View style={styles.distanceFromProvider}>
          <Text style={styles.distanceTitle}>Distance from Provider</Text>
          <Text style={styles.distanceValue}>
            {updates.length > 0
              ? `~${getDistanceKm(
                  parseFloat(updates[0]?.latitude || location.latitude),
                  parseFloat(updates[0]?.longitude || location.longitude),
                  6.5244, // Lagos center lat
                  3.3792 // Lagos center lng
                )} km away`
              : '—'}
          </Text>
        </View>
      )}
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
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.md,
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
      borderRadius: Radius.md,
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
    shareButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: Radius.md,
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    shareText: {
      color: Colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },

    providerCard: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      marginHorizontal: Spacing.lg,
      marginTop: Spacing.md,
    },
    providerAvatar: {
      width: 64,
      height: 64,
      borderRadius: Radius.xl,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.md,
    },
    providerAvatarText: {
      color: Colors.text,
      fontSize: 24,
      fontWeight: 'bold',
    },
    providerInfo: {
      flexDirection: 'column',
      alignItems: 'center',
    },
    providerName: {
      color: Colors.text,
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 2,
    },
    providerRole: {
      color: Colors.textMuted,
      fontSize: 12,
    },

    sharingStatus: {
      color: isSharing ? Colors.emerald : Colors.primary,
      fontSize: 14,
      fontWeight: '600',
      marginTop: Speting.xs,
    },

    locationCard: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      marginHorizontal: Spacing.lg,
      marginTop: Spacing.md,
    },
    locationTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: Spacing.md,
    },
    coordinatesBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: Spacing.md,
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
      padding: Spacing.sm,
      backgroundColor: Colors.surfaceDark,
      borderRadius: Radius.md,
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
    distanceText: {
      color: Colors.textSecondary,
      fontSize: 12,
      marginTop: Spacing.xs,
    },

    updatesSection: {
      marginHorizontal: Spacing.lg,
      marginTop: Spacing.md,
    },
    updatesTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.text,
      marginBottom: Spacing.sm,
    },
    updatesContent: {
      gap: 8,
    },
    updateRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.md,
      backgroundColor: Colors.surfaceDark,
      borderRadius: Radius.md,
    },
    updateTime: {
      color: Colors.textMuted,
      fontSize: 11,
      flex: 1,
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
      height: 200,
      backgroundColor: Colors.surfaceDark,
      borderRadius: Radius.lg,
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: Spacing.lg,
      marginTop: Spacing.md,
    },
    mapText: {
      color: Colors.textMuted,
      fontSize: 13,
    },

    distanceFromProvider: {
      padding: Spacing.lg,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.lg,
      marginHorizontal: Spacing.lg,
      marginTop: Spacing.md,
    },
    distanceTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors.text,
      marginBottom: Spacing.xs,
    },
    distanceValue: {
      color: Colors.text,
      fontSize: 14,
    },

    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      color: Colors.textSecondary,
      fontSize: 14,
      marginHorizontal: 20,
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 40,
    },
    errorText: {
      color: Colors.textMuted,
      fontSize: 16,
      marginHorizontal: 20,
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
  });