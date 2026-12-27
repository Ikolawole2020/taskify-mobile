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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API from '../lib/api';
import { useAuth } from '../lib/auth';
import {
  Colors,
  Spacing,
  Radius,
  Shadow,
  formatPrice,
  getDistanceKm,
  chatStatus,
  paymentStatusLabels,
  statusColors,
  NavItem,
  Fab,
} from '../constants/theme';

export default function ProviderLocationScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user } = useAuth();
  const { id: bookingId } = useLocalSearchParams();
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
    } catch (err: any) {
      console.warn('Error fetching data:', err);
      setError('Failed to load data');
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
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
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
  const backgroundLocationUpdates = useRef<any>(null);

  const startBackgroundLocationUpdates = async (bookingId: string) => {
    try {
      // Request background location permission
      const { status } = await Location.requestBackgroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Background location permission not granted');
      }

      // Start listening for location changes
      backgroundLocationUpdates.current = Location.addListener(
        'location',
        async (location: any) => {
          setLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
          });

          // Send location to API
          try {
            await API.post(`provider-location/update/`, {
              booking_id: bookingId,
              lat: location.coords.latitude,
              lng: location.coords.longitude,
              accuracy: location.coords.accuracy,
            });
          } catch (err) {
            console.warn('Error sending location update:', err);
          }
        }
      );
    } catch (err) {
      console.warn('Error setting up background location:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [bookingId]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Live Location Sharing</Text>
          {isProvider && (
            <TouchableOpacity style={styles.shareButton} onPress={startSharingLocation}>
              <Ionicons
                name={isSharing ? 'location-off-outline' : 'location-outline'}
                size={20}
                color={isSharing ? Colors.rose : Colors.primary}
              />
              <Text style={styles.shareText}>{isSharing ? 'Stop Sharing' : 'Start Sharing'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Provider Card */}
        {isProvider && (
          <View style={styles.providerCard}>
            <View style={styles.providerHeader}>
              <View style={styles.providerAvatar}>
                {provider.avatar ? (
                  <Ionicons name="logo-twitter" size={32} color={Colors.primary} />
                ) : (
                  <Text style={styles.avatarText}>{getInitials(provider.username)}</Text>
                )}
              </View>
              <View style={styles.providerInfo}>
                <Text style={styles.providerLabel}>Artisan</Text>
                <Text style={styles.providerName}>{provider.username || 'Artisan'}</Text>
                {provider.role === 'PROVIDER' && (
                  <Text style={styles.providerRole}>🛠️ Provider</Text>
                )}
              </View>
            </View>

            {/* Sharing Status */}
            <View style={styles.sharingStatus}>
              <View style={styles.statusRow}>
                <Ionicons
                  name={isSharing ? 'location-on-outline' : 'location-off-outline'}
                  size={16}
                  color={isSharing ? Colors.success : Colors.primary}
                />
                <Text style={styles.statusText}>
                  {isSharing ? 'Live Sharing Active' : 'Location Paused'}
                </Text>
              </View>
            </View>

            {/* Current Location */}
            {loading ? (
              <View style={styles.loadingSpinner}>
                <Ionicons name="loader" size={32} color={Colors.primary} />
                <Text style={styles.loadingText}>Fetching location...</Text>
              </View>
            ) : (
              <View style={styles.locationCard}>
                <Text style={styles.locationTitle}>Current Location</Text>
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={18} color={Colors.primary} />
                  <View style={styles.locationDetails}>
                    <Text style={styles.locationLabel}>Coordinates</Text>
                    <Text style={styles.locationValue}>
                      {formatCoordinates(location.latitude, location.longitude)}
                    </Text>
                  </View>
                </View>
                <View style={styles.locationRow}>
                  <Ionicons name="target-outline" size={18} color={Colors.primary} />
                  <View style={styles.locationDetails}>
                    <Text style={styles.locationLabel}>Accuracy</Text>
                    <Text style={styles.locationValue}>{location.accuracy > 0 ? `${location.accuracy}m` : '--'}</Text>
                  </View>
                </View>

                {/* Recent Updates */}
                <View style={styles.updatesSection}>
                  <Text style={styles.updatesTitle}>Location Updates</Text>
                  <View style={styles.updatesContent}>
                    {updates.slice(0, 3).map((upd: any, idx: number) => (
                      <View key={idx} style={styles.updateRow}>
                        <Text style={styles.updateTime}>{new Date(upd.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                        <Ionicons name="map-outline" size={14} color={Colors.textMuted} />
                        <Text style={styles.updateCoords}>
                          {upd.latitude.toFixed(4)}, {upd.longitude.toFixed(4)}
                        </Text>
                        <Text style={styles.updateAccuracy}>{upd.accuracy > 0 ? `${upd.accuracy}m` : '—'}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {/* Distance from provider (for customer view) */}
            {!isProvider && (
              <View style={styles.distanceCard}>
                <Text style={styles.distanceTitle}>Distance from Provider</Text>
                <Text style={styles.distanceValue}>Tracking...</Text>
              </View>
            )}
          </View>
        )}

        {/* Customer view - just show location info */}
        {!isProvider && (
          <View style={styles.customerView}>
            <Text style={styles.customerTitle} numberOfLines={1}>
              Tracking Provider
            </Text>
            <Ionicons name="map-outline" size={48} color={Colors.secondary} />
            <Text style={styles.customerSubtitle}>Provider's live location will appear here</Text>
          </View>
        )}

        {/* Bottom FAB for providers */}
        {isProvider && (
          <Fab onPress={startSharingLocation}>
            <Ionicons name={isSharing ? 'location-off' : 'location'} size={28} color="#ffffff" />
          </Fab>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceDark,
  },
  backText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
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

  // Provider Card - premium design
  providerCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadow.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  providerAvatar: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  providerInfo: {
    flex: 1,
  },
  providerLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
  },
  providerName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  providerRole: {
    color: Colors.textMuted,
    fontSize: 12,
  },

  // Sharing Status
  sharingStatus: {
    marginBottom: Spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.sm,
  },
  statusText: {
    fontSize: 12,
    color: Colors.textMuted,
  },

  // Location Card
  locationCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  locationIcon: {
    color: Colors.primary,
    fontSize: 18,
  },
  locationDetails: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  locationValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },

  // Updates Section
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
    gap: Spacing.sm,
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

  // Map Placeholder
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

  // Distance Card (customer view)
  distanceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.md,
    alignItems: 'center',
  },
  distanceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  distanceValue: {
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },

  // Customer View
  customerView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  customerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  customerSubtitle: {
    color: Colors.textMuted,
    fontSize: 14,
  },

  // Bottom FAB
  fab: {
    position: 'absolute',
    bottom: Spacing.xl + 16,
    right: Spacing.xl,
    ...Fab,
  },

  // Error Text
  errorText: {
    color: Colors.error,
    marginTop: Spacing.lg,
    textAlign: 'center',
    fontSize: 14,
  },

  // Loading
  loadingSpinner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginHorizontal: 20,
    marginTop: Spacing.md,
  },
});