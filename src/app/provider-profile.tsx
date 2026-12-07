import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage } from '../lib/api';
import { Colors, getInitials, formatPrice, formatDate } from '../constants/theme';
import RemoteImage from '../components/RemoteImage';
import VerifiedBadge from '../components/VerifiedBadge';
import ProviderMap from '../components/ProviderMap';

export default function ProviderProfileScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [provider, setProvider] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [providerRes] = await Promise.all([
          API.get(`providers/${id}/`),
          API.get(`reviews/?provider=${id}`).catch(() => ({ data: [] })),
        ]);

        setProvider(providerRes.data);

        // Fetch reviews separately
        try {
          const reviewsRes = await API.get(`reviews/?provider=${id}`);
          const providerReviews = Array.isArray(reviewsRes.data)
            ? reviewsRes.data.filter(
                (r: any) => r.provider === Number(id) || r.provider?.id === Number(id)
              )
            : [];
          setReviews(providerReviews);
        } catch (e) {
          console.warn('Error fetching reviews:', e);
        }
      } catch (error) {
        console.warn('Failed to load provider profile:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id && id !== 'undefined') fetchData();
  }, [id]);

  const getInitialsLocal = (name = '') =>
    name
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Provider Profile</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </View>
    );
  }

  if (!provider) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Provider Profile</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.notFoundBox}>
          <Ionicons name="person-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.notFoundTitle}>Provider Not Found</Text>
          <Text style={styles.notFoundSubtitle}>
            The service provider profile you are looking for does not exist.
          </Text>
          <TouchableOpacity style={styles.homeButton} onPress={() => router.replace('/(tabs)/home')}>
            <Text style={styles.homeButtonText}>← Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const username = provider.user?.username || 'Artisan';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {username}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Provider Header Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileHeaderRow}>
            <RemoteImage
              uri={provider.user?.profile_picture}
              style={styles.avatarLarge}
              fallback={
                <Text style={styles.avatarLargeText}>{getInitialsLocal(username)}</Text>
              }
            />
            <View style={styles.profileInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {username}
                </Text>
                {provider.is_verified && <VerifiedBadge size="large" />}
              </View>
              <Text style={styles.profileMeta}>📍 {provider.city || 'Lagos'}</Text>
              {provider.latitude && provider.longitude && (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.profileMeta}>📍 Precise location</Text>
                  <ProviderMap
                    latitude={Number(provider.latitude)}
                    longitude={Number(provider.longitude)}
                    title={username}
                    height={180}
                  />
                </View>
              )}
              <Text style={styles.profileMeta}>
                ⚡ {provider.years_of_experience || 1} year
                {provider.years_of_experience !== 1 ? 's' : ''} experience
              </Text>
            </View>
          </View>

          {/* Rating & Availability */}
          <View style={styles.ratingRow}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={18} color={Colors.amber} />
              <Text style={styles.ratingValue}>
                {provider.average_rating > 0 ? Number(provider.average_rating).toFixed(1) : 'New'}
              </Text>
            </View>
            <View
              style={[
                styles.availabilityBadge,
                provider.is_available ? styles.available : styles.busy,
              ]}
            >
              <View
                style={[styles.statusDot, provider.is_available ? styles.dotAvailable : styles.dotBusy]}
              />
              <Text
                style={[
                  styles.availabilityText,
                  { color: provider.is_available ? Colors.emerald : Colors.rose },
                ]}
              >
                {provider.is_available ? 'Available for Hiring' : 'Currently Busy'}
              </Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{provider.total_jobs_completed || 0}</Text>
              <Text style={styles.statLabel}>Jobs Done</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: Colors.blueLight }]}>
                {provider.total_reviews || reviews.length}
              </Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: Colors.emerald }]}>
                {provider.city || 'Lagos'}
              </Text>
              <Text style={styles.statLabel}>City</Text>
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>ABOUT PROVIDER</Text>
          <Text style={styles.aboutText}>
            {provider.bio ||
              'This provider has not added a detailed biography yet, but is available for direct job bookings.'}
          </Text>
        </View>

        {/* Services Offered */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Services Offered</Text>
          <Text style={styles.sectionCount}>{provider.services?.length || 0} Listed</Text>
        </View>

        {provider.services && provider.services.length > 0 ? (
          <View style={styles.servicesList}>
            {provider.services.map((service: any) => (
              <TouchableOpacity
                key={service.id}
                style={styles.serviceCard}
                onPress={() =>
                  router.push({
                    pathname: '/service-detail' as any,
                    params: { id: service.id.toString() },
                  })
                }
              >
                <View style={styles.serviceCardHeader}>
                  <View style={styles.serviceCatBadge}>
                    <Text style={styles.serviceCatText}>
                      {service.category_name || service.category?.name || 'General'}
                    </Text>
                  </View>
                  <Text style={styles.serviceDuration}>
                    ⏱️ {service.duration_hours || 1} hr{service.duration_hours > 1 ? 's' : ''}
                  </Text>
                </View>

                <Text style={styles.serviceTitle}>{service.title}</Text>
                <Text style={styles.serviceDesc} numberOfLines={2}>
                  {service.description || 'Professional execution with satisfaction guaranteed.'}
                </Text>

                <View style={styles.serviceFooter}>
                  <Text style={styles.servicePrice}>{formatPrice(service.price)}</Text>
                  <TouchableOpacity
                    style={styles.bookServiceBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/service-detail' as any,
                        params: { id: service.id.toString() },
                      })
                    }
                  >
                    <Text style={styles.bookServiceText}>Book Service</Text>
                    <Ionicons name="arrow-forward" size={12} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>This provider has no active service listings available.</Text>
          </View>
        )}

        {/* Portfolio Gallery */}
        {provider.portfolio_images && provider.portfolio_images.length > 0 && (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Portfolio ({provider.portfolio_images.length})</Text>
          </View>
        )}
        {provider.portfolio_images && provider.portfolio_images.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.portfolioScroll}
          >
            {provider.portfolio_images.map((item: any) => (
              <View key={item.id} style={styles.portfolioItem}>
                <RemoteImage
                  uri={item.image}
                  style={styles.portfolioImage}
                  contentFit="cover"
                  fallback={
                    <Ionicons name="image-outline" size={28} color={Colors.textMuted} />
                  }
                />
                {item.caption ? (
                  <Text style={styles.portfolioCaption} numberOfLines={2}>
                    {item.caption}
                  </Text>
                ) : null}
              </View>
            ))}
          </ScrollView>
        )}

        {/* Reviews */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Client Reviews ({reviews.length})</Text>
        </View>

        {reviews.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No reviews recorded for this provider yet.</Text>
          </View>
        ) : (
          <View style={styles.reviewsList}>
            {reviews.map((review: any) => (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewCustomer}>
                    {review.customer_name || review.customer?.username || 'Verified Customer'}
                  </Text>
                  <View style={styles.reviewStars}>
                    {[...Array(5)].map((_, i) => (
                      <Ionicons
                        key={i}
                        name={i < (review.rating || 5) ? 'star' : 'star-outline'}
                        size={13}
                        color={i < (review.rating || 5) ? Colors.amber : Colors.textMuted}
                      />
                    ))}
                  </View>
                </View>

                {review.comment && (
                  <Text style={styles.reviewComment}>"{review.comment}"</Text>
                )}

                <Text style={styles.reviewDate}>
                  {review.created_at ? formatDate(review.created_at) : 'Recently submitted'}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notFoundBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  notFoundTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 12,
  },
  notFoundSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  homeButton: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 16,
  },
  homeButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarLargeText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    flexShrink: 1,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedText: {
    fontSize: 9,
    color: Colors.emerald,
    fontWeight: '700',
  },
  profileMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 14,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  available: {
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
    borderWidth: 1,
  },
  busy: {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderColor: 'rgba(244, 63, 94, 0.3)',
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotAvailable: {
    backgroundColor: Colors.emerald,
  },
  dotBusy: {
    backgroundColor: Colors.rose,
  },
  availabilityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surfaceDark,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  aboutText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionCount: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  portfolioScroll: {
    gap: 12,
    paddingBottom: 20,
  },
  portfolioItem: {
    width: 140,
  },
  portfolioImage: {
    width: 140,
    height: 110,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  portfolioCaption: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  servicesList: {
    gap: 12,
    marginBottom: 20,
  },
  serviceCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    padding: 14,
  },
  serviceCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceCatBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderColor: 'rgba(37, 99, 235, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  serviceCatText: {
    fontSize: 10,
    color: Colors.blueLight,
    fontWeight: '600',
  },
  serviceDuration: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 6,
  },
  serviceDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 10,
  },
  serviceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 10,
  },
  servicePrice: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.emerald,
  },
  bookServiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.blue,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  bookServiceText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  reviewsList: {
    gap: 10,
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewCustomer: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewComment: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  reviewDate: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 8,
  },
});