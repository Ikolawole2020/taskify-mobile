import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Colors, formatPrice } from '../../constants/theme';

export default function DashboardTab() {
  const styles = getStyles();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bookingsRes, servicesRes] = await Promise.all([
        API.get('bookings/'),
        API.get('services/?mine=true').catch(() => ({ data: [] })),
      ]);

      setBookings(bookingsRes.data || []);
      setServices(servicesRes.data || []);
    } catch (error) {
      console.warn('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    refreshUser();
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const pendingBookings = bookings.filter((b) => b.status === 'PENDING');
  const acceptedBookings = bookings.filter((b) => b.status === 'ACCEPTED');
  const completedBookings = bookings.filter((b) => b.status === 'COMPLETED');

  const totalEarnings = completedBookings.reduce((sum, b) => sum + Number(b.price || 0), 0);
  const activeServices = services.filter((s: any) => s.is_active).length;

  const stats = [
    { label: 'Pending', value: pendingBookings.length.toString(), icon: 'time-outline' as const, color: Colors.amber },
    { label: 'Active Jobs', value: acceptedBookings.length.toString(), icon: 'sync-outline' as const, color: Colors.blueLight },
    { label: 'Completed', value: completedBookings.length.toString(), icon: 'checkmark-circle-outline' as const, color: Colors.emerald },
    { label: 'Earnings', value: formatPrice(totalEarnings), icon: 'wallet-outline' as const, color: Colors.text },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <Text style={styles.headerSubtitle}>
            Welcome back, {user?.first_name || user?.username || 'Provider'} 👋
          </Text>
        </View>
        <TouchableOpacity
          style={styles.notifButton}
          onPress={() => router.push('/(tabs)/inbox' as any)}
        >
          <Ionicons name="notifications-outline" size={22} color={Colors.text} />
          <View style={styles.notifDot} />
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
        >
          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            {stats.map((stat, i) => (
              <View key={i} style={styles.statCard}>
                <View style={styles.statIconRow}>
                  <Ionicons name={stat.icon} size={18} color={stat.color} />
                </View>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>My Services</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/service-create' as any)}
            >
              <View style={[styles.actionIcon, { backgroundColor: 'rgba(37, 99, 235, 0.1)' }]}>
                <Ionicons name="add-circle-outline" size={20} color={Colors.blueLight} />
              </View>
              <Text style={styles.actionTitle}>Add Service</Text>
              <Text style={styles.actionSubtitle}>Create a new listing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/(tabs)/services')}
            >
              <View style={[styles.actionIcon, { backgroundColor: 'rgba(52, 211, 153, 0.1)' }]}>
                <Ionicons name="construct-outline" size={20} color={Colors.emerald} />
              </View>
              <Text style={styles.actionTitle}>Manage Services</Text>
              <Text style={styles.actionSubtitle}>{activeServices} active · {services.length} total</Text>
            </TouchableOpacity>
          </View>

          {/* Pending Requests */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Pending Requests</Text>
            {pendingBookings.length > 0 && (
              <TouchableOpacity onPress={() => router.push('/(tabs)/bookings')}>
                <Text style={styles.viewAllText}>View all →</Text>
              </TouchableOpacity>
            )}
          </View>

          {pendingBookings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="checkmark-done" size={24} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No pending booking requests at the moment.</Text>
            </View>
          ) : (
            <View style={styles.bookingList}>
              {pendingBookings.slice(0, 3).map((booking: any) => (
                <TouchableOpacity
                  key={booking.id}
                  style={styles.bookingCard}
                  onPress={() => router.push('/(tabs)/bookings')}
                >
                  <View style={styles.bookingInfo}>
                    <Text style={styles.bookingTitle} numberOfLines={1}>
                      {booking.title || booking.service?.title || 'Service Booking'}
                    </Text>
                    <Text style={styles.bookingMeta}>
                      {booking.scheduled_date} · {booking.scheduled_time} ·{' '}
                      {formatPrice(booking.price || 0)}
                    </Text>
                  </View>
                  <View style={styles.reviewArrow}>
                    <Text style={styles.reviewArrowText}>Review</Text>
                    <Ionicons name="chevron-forward" size={14} color={Colors.blueLight} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Active Jobs */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Jobs</Text>
          </View>

          {acceptedBookings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="briefcase-outline" size={24} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No active jobs right now.</Text>
            </View>
          ) : (
            <View style={styles.bookingList}>
              {acceptedBookings.slice(0, 3).map((booking: any) => (
                <TouchableOpacity
                  key={booking.id}
                  style={styles.bookingCard}
                  onPress={() => router.push('/(tabs)/bookings')}
                >
                  <View style={styles.bookingInfo}>
                    <Text style={styles.bookingTitle} numberOfLines={1}>
                      {booking.title || booking.service?.title || 'Service Booking'}
                    </Text>
                    <Text style={styles.bookingMeta}>
                      {booking.scheduled_date} · {booking.address || 'Lagos'}
                    </Text>
                  </View>
                  <View style={styles.inProgressBadge}>
                    <Text style={styles.inProgressText}>In Progress</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTitle: { fontSize: 24, fontWeight: '900', color: Colors.text, letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  statCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
  },
  statIconRow: { marginBottom: 6 },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, marginBottom: 12 },
  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 12,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTitle: { fontSize: 13, fontWeight: '700', color: Colors.text },
  actionSubtitle: { fontSize: 10, color: Colors.textSecondary, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllText: { fontSize: 12, color: Colors.blueLight, fontWeight: '600' },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
    gap: 6,
  },
  emptyText: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },
  bookingList: { gap: 10, marginBottom: 24 },
  bookingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 14,
  },
  bookingInfo: { flex: 1, marginRight: 10 },
  bookingTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  bookingMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 3 },
  reviewArrow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  reviewArrowText: { fontSize: 11, color: Colors.blueLight, fontWeight: '600' },
  inProgressBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: 'rgba(59, 130, 246, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  inProgressText: { fontSize: 10, color: Colors.blueLight, fontWeight: '700' },
});