import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  RefreshControl,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API from '../../lib/api';
import {
  Colors,
  getCategoryIcon,
  getInitials,
  formatPrice,
  Spacing,
  Radius,
  Shadow,
  NavItem,
  Toast,
  formatCoordinates,
  getDistanceKm,
  statusColors,
  chatStatus,
  paymentStatusLabels,
  actionButtonStyles,
} from '../../constants/theme';
import RemoteImage from '../../components/RemoteImage';
import VerifiedBadge from '../../components/VerifiedBadge';
import CategoryPicker from '../../components/CategoryPicker';

export default function HomeScreen() {
  const styles = getStyles();
  const router = useRouter();

  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [catPickerOpen, setCatPickerOpen] = useState(false);
  const [searchTimer, setSearchTimer] = useState<any>(null);
  const [city, setCity] = useState('');
  const [ordering, setOrdering] = useState('newest');

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (city.trim()) params.set('city', city.trim());
    if (selectedCategory !== 'All') {
      const cat = categories.find((c: any) => c.name === selectedCategory);
      if (cat?.slug) params.set('category', cat.slug);
    }
    if (ordering && ordering !== 'newest') params.set('ordering', ordering);
    const qs = params.toString();
    return qs ? `services/?${qs}` : 'services/';
  }, [search, city, selectedCategory, ordering, categories]);

  const fetchServices = useCallback(async () => {
    try {
      const servicesRes = await API.get(buildQuery());
      setServices(servicesRes.data || []);
    } catch (error) {
      console.warn('Error loading services:', error);
    }
  }, [buildQuery]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [categoriesRes, providersRes] = await Promise.all([
        API.get('categories/'),
        API.get('providers/'),
      ]);
      setCategories(categoriesRes.data || []);
      setProviders(providersRes.data || []);
      await fetchServices();
    } catch (error) {
      console.warn('Error loading marketplace data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchServices]);

  const handleSearch = (text: string) => {
    setSearch(text);
    if (searchTimer) clearTimeout(searchTimer);
    const timer = setTimeout(() => {
      fetchData();
    }, 500);
    setSearchTimer(timer);
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchServices(), 400);
    return () => clearTimeout(timer);
  }, [search, city, selectedCategory, ordering]);

  // Initial load: categories + providers (+ first page of services)
  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const filteredServices =
    selectedCategory === 'All'
      ? services
      : services.filter(
          (s: any) => s.category?.name?.toLowerCase() === selectedCategory.toLowerCase()
        );

  const popularCategories = categories.slice(0, 8);
  const topProviders = providers.slice(0, 4);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>BookNfix</Text>
          <Text style={styles.headerSubtitle}>Find expert pros near you</Text>
        </View>
        <TouchableOpacity
          style={styles.notifButton}
          onPress={() => router.push('/(tabs)/inbox' as any)}
        >
          <Ionicons name="notifications-outline" size={22} color={Colors.text} />
          <View style={styles.notifDot} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredServices}
        keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            {/* HERO SECTION */}
            <View style={styles.heroSection}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>✨ Trusted Local Artisans</Text>
              </View>

              <Text style={styles.heroTitle}>
                Book expert local pros for{' '}
                <Text style={styles.gradientText}>any task, instantly.</Text>
              </Text>

              <Text style={styles.heroSubtitle}>
                From emergency repairs to home transformations—hire verified professionals with
                transparent pricing.
              </Text>

              {/* SEARCH BAR */}
              <View style={styles.searchBarContainer}>
                <Ionicons name="search" size={18} color={Colors.textSecondary} />
                <TextInput
                  style={styles.searchInput}
                  value={search}
                  onChangeText={handleSearch}
                  placeholder="Search service (e.g. Plumber, AC)"
                  placeholderTextColor={Colors.textMuted}
                />
                {search ? (
                  <TouchableOpacity onPress={() => { setSearch(''); fetchData(); }}>
                    <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* CITY + SORT FILTERS */}
              <View style={styles.filterRow}>
                <View style={[styles.searchBarContainer, { flex: 1 }]}>
                  <Ionicons name="location-outline" size={16} color={Colors.textSecondary} />
                  <TextInput
                    style={styles.searchInput}
                    value={city}
                    onChangeText={setCity}
                    placeholder="City (e.g. Lagos)"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ flexGrow: 0 }}
                  contentContainerStyle={styles.sortChips}
                >
                  {[['rating', 'Top Rated'], ['price', '₦ Low'], ['-price', '₦ High']].map(
                    ([value, label]) => (
                      <TouchableOpacity
                        key={value}
                        style={[styles.sortChip, ordering === value && styles.sortChipActive]}
                        onPress={() => setOrdering(ordering === value ? 'newest' : value)}
                      >
                        <Text style={[styles.sortChipText, ordering === value && styles.sortChipTextActive]}>
                          {label}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}
                </ScrollView>
              </View>

              {/* TRUST BADGES */}
              <View style={styles.trustRow}>
                <View style={styles.trustItem}>
                  <Ionicons name="checkmark-circle" size={12} color={Colors.emerald} />
                  <Text style={styles.trustText}>Verified Pros</Text>
                </View>
                <View style={styles.trustItem}>
                  <Ionicons name="shield-checkmark" size={12} color={Colors.primary} />
                  <Text style={styles.trustText}>Secure Bookings</Text>
                </View>
                <View style={styles.trustItem}>
                  <Ionicons name="star" size={12} color={Colors.accent} />
                  <Text style={styles.trustText}>4.9/5 Rating</Text>
                </View>
              </View>

              {/* CATEGORY FILTER */}
              <View style={styles.filterSection}>
                <TouchableOpacity
                  style={styles.catFilterButton}
                  activeOpacity={0.7}
                  onPress={() => setCatPickerOpen(true)}
                >
                  <Ionicons name="grid-outline" size={16} color={Colors.textSecondary} />
                  <Text style={styles.catFilterButtonText}>
                    Category: {selectedCategory}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
                </TouchableOpacity>

                <CategoryPicker
                  visible={catPickerOpen}
                  onClose={() => setCatPickerOpen(false)}
                  title="Filter by category"
                  options={[
                    { id: 'All', name: 'All' },
                    ...categories.map((c) => ({ id: c.id, name: c.name })),
                  ]}
                  selectedName={selectedCategory}
                  onSelect={(opt) => setSelectedCategory(opt.name)}
                />
              </View>

              {/* SERVICES HEADER */}
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>
                    {selectedCategory === 'All' ? 'Featured Services' : `${selectedCategory} Services`}
                  </Text>
                  <Text style={styles.sectionSubtitle}>Book top-rated professionals instantly</Text>
                </View>
                <View style={styles.badgeCount}>
                  <Text style={styles.badgeCountText}>{filteredServices.length} available</Text>
                </View>
              </View>
            </View>

            {/* CATEGORY GRID */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Explore Categories</Text>
              </View>
              <View style={styles.catGrid}>
                {popularCategories.map((cat: any) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCategory(cat.name)}
                    style={styles.catTile}
                  >
                    <View style={styles.catTileIcon}>
                      <Text style={{ fontSize: 22 }}>{getCategoryIcon(cat.name)}</Text>
                    </View>
                    <Text style={styles.catTileText} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* TOP RATED PROS */}
            <View style={[styles.section, { marginBottom: 20 }]}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Top Rated Artisans</Text>
                  <Text style={styles.sectionSubtitle}>Hire the highest-rated experts</Text>
                </View>
              </View>

              <View style={styles.providerList}>
                {topProviders.map((provider: any) => (
                  <TouchableOpacity
                    key={provider.id}
                    style={styles.providerCard}
                    onPress={() =>
                      router.push({
                        pathname: '/provider-profile' as any,
                        params: { id: provider.id.toString() },
                      })
                    }
                  >
                    <RemoteImage
                      uri={provider.user?.profile_picture}
                      style={styles.providerAvatar}
                      fallback={
                        <Text style={styles.avatarText}>
                          {getInitials(provider.user?.username || 'P')}
                        </Text>
                      }
                    />
                    <View style={styles.providerInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Text style={styles.providerName} numberOfLines={1}>
                          {provider.user?.username || 'Provider'}
                        </Text>
                        {provider.is_verified && <VerifiedBadge />}
                        {!provider.is_verified && (
                          <Text style={styles.providerNotVerified} numberOfLines={1}>
                            (Not Verified)
                          </Text>
                        )}
                      </View>
                      <Text style={styles.providerCity}>📍 {provider.city || 'Lagos'}</Text>
                    </View>
                    <View style={styles.ratingBox}>
                      <Ionicons name="star" size={14} color={Colors.accent} />
                      <Text style={styles.ratingText}>
                        {provider.average_rating > 0
                          ? Number(provider.average_rating).toFixed(1)
                          : 'New'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        }
        ListEmptyComponent={
          loading && !refreshing ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>No services found</Text>
              <Text style={styles.emptySubtitle}>Try selecting another category or keyword.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.9}
            onPress={() =>
              router.push({
                pathname: '/service-detail' as any,
                params: { id: item.id.toString() },
              })
            }
            style={styles.serviceCard}
          >
            <View style={styles.serviceCardTop}>
              <Text style={{ fontSize: 36 }}>{getCategoryIcon(item.category?.name)}</Text>
              <View style={styles.catBadge}>
                <Text style={styles.catBadgeText}>{item.category?.name || 'General'}</Text>
              </View>
              {item.provider && item.provider.is_verified === false && (
                <View style={styles.notVerifiedBadge}>
                  <Text style={styles.notVerifiedBadgeText}>⏳ Not Verified</Text>
                </View>
              )}
            </View>

            <View style={styles.serviceContent}>
              <Text style={styles.serviceTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.serviceDesc} numberOfLines={2}>
                {item.description || 'Professional and reliable service provider ready to assist.'}
              </Text>

              <View style={styles.serviceFooter}>
                <View style={styles.serviceFooterLeft}>
                  {item.provider && (
                    <View style={styles.providerRating}>
                      <Ionicons name="star" size={12} color={Colors.amber} />
                      <Text style={styles.providerRatingText}>
                        {item.provider.average_rating > 0
                          ? Number(item.provider.average_rating).toFixed(1)
                          : 'New'}
                        {item.provider.total_reviews > 0 && (
                          <Text style={styles.providerRatingCount}>
                            ({item.provider.total_reviews})
                          </Text>
                        )}
                      </Text>
                    </View>
                  )}
                  <View>
                    <Text style={styles.priceLabel}>Starting at</Text>
                    <Text style={styles.priceValue}>{formatPrice(item.price)}</Text>
                  </View>
                </View>
                <View style={styles.bookButton}>
                  <Text style={styles.bookButtonText}>Book</Text>
                  <Ionicons name="arrow-forward" size={12} color={Colors.primary} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListFooterComponent={
          <>
            {/* EXPLORE CATEGORIES */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Explore Categories</Text>
              </View>
              <View style={styles.catGrid}>
                {popularCategories.map((cat: any) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCategory(cat.name)}
                    style={styles.catTile}
                  >
                    <View style={styles.catTileIcon}>
                      <Text style={{ fontSize: 22 }}>{getCategoryIcon(cat.name)}</Text>
                    </View>
                    <Text style={styles.catTileText} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* TOP RATED PROS */}
            <View style={[styles.section, { marginBottom: 20 }]}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Top Rated Artisans</Text>
                  <Text style={styles.sectionSubtitle}>Hire the highest-rated experts</Text>
                </View>
              </View>

              <View style={styles.providerList}>
                {topProviders.map((provider: any) => (
                  <TouchableOpacity
                    key={provider.id}
                    style={styles.providerCard}
                    onPress={() =>
                      router.push({
                        pathname: '/provider-profile' as any,
                        params: { id: provider.id.toString() },
                      })
                    }
                  >
                    <RemoteImage
                      uri={provider.user?.profile_picture}
                      style={styles.providerAvatar}
                      fallback={
                        <Text style={styles.avatarText}>
                          {getInitials(provider.user?.username || 'P')}
                        </Text>
                      }
                    />
                    <View style={styles.providerInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Text style={styles.providerName} numberOfLines={1}>
                          {provider.user?.username || 'Provider'}
                        </Text>
                        {provider.is_verified && <VerifiedBadge />}
                        {!provider.is_verified && (
                          <Text style={styles.providerNotVerified} numberOfLines={1}>
                            (Not Verified)
                          </Text>
                        )}
                      </View>
                      <Text style={styles.providerCity}>📍 {provider.city || 'Lagos'}</Text>
                    </View>
                    <View style={styles.ratingBox}>
                      <Ionicons name="star" size={14} color={Colors.accent} />
                      <Text style={styles.ratingText}>
                        {provider.average_rating > 0
                          ? Number(provider.average_rating).toFixed(1)
                          : 'New'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </>
        }
        contentContainerStyle={styles.listContent}
      />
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
      paddingTop: 12,
      paddingBottom: 8,
    },
    headerLeft: {
      flex: 1,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: '900',
      color: Colors.text,
      letterSpacing: -0.5,
    },
    headerSubtitle: {
      fontSize: 12,
      color: Colors.textSecondary,
      marginTop: 2,
    },
    notifButton: {
      width: 40,
      height: 40,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    notifDot: {
      position: 'absolute',
      top: 9,
      right: 9,
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: Colors.primary,
    },
    listContent: {
      paddingBottom: 30,
    },
    heroSection: {
      padding: Spacing.lg,
      alignItems: 'center',
      marginBottom: Spacing.xl,
      backgroundColor: Colors.surface,
      borderRadius: Radius.lg,
      marginHorizontal: Spacing.lg,
    },
    badge: {
      backgroundColor: `rgba(${Math.floor(139)}, ${Math.floor(92)}, ${Math.floor(246)}, 0.1)`,
      borderColor: `rgba(${Math.floor(139)}, ${Math.floor(92)}, ${Math.floor(246)}, 0.25)`,
      borderWidth: 1,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: Radius.xl,
      marginBottom: 14,
    },
    badgeText: {
      color: Colors.primary,
      fontSize: 11,
      fontWeight: '600',
    },
    heroTitle: {
      fontSize: 26,
      fontWeight: '900',
      color: Colors.text,
      textAlign: 'center',
      lineHeight: 34,
      marginBottom: 10,
    },
    gradientText: {
      color: Colors.primary,
    },
    heroSubtitle: {
      fontSize: 12,
      color: Colors.textSecondary,
      textAlign: 'center',
      lineHeight: 17,
      marginBottom: 18,
    },
    searchBarContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: Radius.lg,
      width: '100%',
      height: 52,
      paddingHorizontal: 16,
      gap: 8,
      marginBottom: 20,
    },
    searchInput: {
      flex: 1,
      color: Colors.text,
      fontSize: 15,
    },
    filterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 14,
    },
    sortChips: {
      flexDirection: 'row',
      gap: 6,
    },
    sortChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    sortChipActive: {
      backgroundColor: Colors.surfaceDark,
      borderColor: Colors.primary,
    },
    sortChipText: {
      fontSize: 11,
      fontWeight: '600',
      color: Colors.textSecondary,
    },
    sortChipTextActive: {
      color: '#ffffff',
    },
    trustRow: {
      flexDirection: 'row',
      gap: 14,
      marginTop: 2,
      flexWrap: 'wrap',
      justifyContent: 'center',
    },
    trustItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    trustText: {
      fontSize: 10,
      color: Colors.textSecondary,
      fontWeight: '500',
    },
    filterSection: {
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: Colors.borderLight,
      backgroundColor: Colors.surfaceDark,
      paddingVertical: 12,
    },
    catFilterButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: Radius.md,
      gap: 8,
    },
    catFilterButtonText: {
      flex: 1,
      color: Colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    section: {
      padding: Spacing.lg,
      paddingHorizontal: Spacing.lg,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: Spacing.md,
      paddingTop: Spacing.md,
      marginBottom: Spacing.md,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: Colors.text,
    },
    sectionSubtitle: {
      fontSize: 11,
      color: Colors.textSecondary,
      marginTop: 2,
    },
    badgeCount: {
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: Radius.md,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    badgeCountText: {
      color: Colors.textLight,
      fontSize: 11,
      fontWeight: '600',
    },
    centerLoading: {
      paddingVertical: 50,
      alignItems: 'center',
    },
    emptyBox: {
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: 30,
      alignItems: 'center',
      marginHorizontal: 20,
    },
    emptyTitle: {
      color: Colors.text,
      fontSize: 15,
      fontWeight: 'bold',
      marginTop: 8,
    },
    emptySubtitle: {
      color: Colors.textSecondary,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 4,
    },
    serviceCard: {
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: Radius.lg,
      overflow: 'hidden',
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.md,
    },
    serviceCardTop: {
      height: 90,
      backgroundColor: Colors.surfaceDark,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
    },
    catBadge: {
      position: 'absolute',
      top: 10,
      left: 10,
      backgroundColor: `rgba(0,0,0,0.6)`,
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    catBadgeText: {
      color: '#ffffff',
      fontSize: 10,
      fontWeight: '600',
    },
    notVerifiedBadge: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: `rgba(${Math.floor(245)}, ${Math.floor(158)}, ${Math.floor(11)}, 0.92)`,
      borderRadius: Radius.sm,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    notVerifiedBadgeText: {
      color: '#1e1e1e',
      fontSize: 10,
      fontWeight: '700',
    },
    serviceContent: {
      padding: Spacing.md,
    },
    serviceTitle: {
      fontSize: 15,
      fontWeight: 'bold',
      color: Colors.text,
      marginBottom: 4,
    },
    serviceDesc: {
      fontSize: 12,
      color: Colors.textSecondary,
      lineHeight: 16,
      marginBottom: 12,
    },
    serviceFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: Colors.borderLight,
      paddingTop: 10,
    },
    serviceFooterLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    providerRating: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingHorizontal: 6,
      paddingVertical: 2,
      backgroundColor: 'rgba(255, 193, 7, 0.1)',
      borderRadius: Radius.sm,
    },
    providerRatingText: {
      fontSize: 11,
      fontWeight: '700',
      color: Colors.amber,
    },
    providerRatingCount: {
      fontSize: 9,
      color: Colors.textMuted,
      marginLeft: 2,
    },
    priceLabel: {
      fontSize: 9,
      color: Colors.textMuted,
      textTransform: 'uppercase',
    },
    priceValue: {
      fontSize: 14,
      fontWeight: '800',
      color: Colors.emerald,
    },
    bookButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: actionButtonStyles.accept.background,
      borderColor: actionButtonStyles.accept.borderColor,
      borderWidth: 1,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: Radius.md,
    },
    bookButtonText: {
      color: actionButtonStyles.accept.color,
      fontSize: 11,
      fontWeight: 'bold',
    },
    catGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      paddingHorizontal: Spacing.lg,
    },
    catTile: {
      width: '22%',
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: Radius.md,
      padding: 10,
      alignItems: 'center',
    },
    catTileIcon: {
      width: 40,
      height: 40,
      borderRadius: Radius.md,
      backgroundColor: `rgba(${Math.floor(37)}, ${Math.floor(99)}, ${Math.floor(235)}, 0.1)`,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    catTileText: {
      color: Colors.text,
      fontSize: 10,
      fontWeight: 'bold',
      textAlign: 'center',
    },
    providerList: {
      paddingHorizontal: Spacing.lg,
      gap: 12,
    },
    providerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: Radius.lg,
      padding: 14,
    },
    providerAvatar: {
      width: 44,
      height: 44,
      borderRadius: Radius.md,
      backgroundColor: Colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: 14,
    },
    providerInfo: {
      flex: 1,
      marginLeft: 12,
    },
    providerName: {
      color: Colors.text,
      fontWeight: 'bold',
      fontSize: 14,
    },
    providerNotVerified: {
      color: Colors.accent,
      fontSize: 10,
      fontWeight: '600',
    },
    providerCity: {
      color: Colors.textSecondary,
      fontSize: 11,
      marginTop: 2,
    },
    ratingBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: `rgba(${Math.floor(251)}, ${Math.floor(191)}, ${Math.floor(36)}, 0.1)`,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: Radius.md,
    },
    ratingText: {
      color: Colors.accent,
      fontWeight: 'bold',
      fontSize: 12,
    },
    footer: {
      padding: Spacing.lg,
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: Colors.borderLight,
      marginTop: 10,
    },
    footerText: {
      color: Colors.textMuted,
      fontSize: 11,
    },
  });