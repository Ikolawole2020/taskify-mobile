import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo/router';
import { Ionicons } from '@expo/vector-icons';
import API, { tokenStorage, getApiErrorMessage } from '../lib/api';
import {
  Colors,
  formatPrice,
  Spacing,
  Radius,
  Shadow,
  statusColors,
  chatStatus,
  paymentStatusLabels,
  actionButtonStyles,
} from '../constants/theme';

export default function ProviderServicesScreen() {
  const styles = getStyles();
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingId, setTogglingId] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [myServices, setMyServices] = useState(false);

  const [user] = useAuth();

  const fetchServices = useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get('services/');
        setServices(res.data || []);
      } catch (error) {
        console.warn('Error loading services:', error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    load();
  }, []);

  const filteredServices = services.filter((s: any) => {
    const matchesStatus =
      statusFilter === 'ALL' ||
      s.status === statusFilter ||
      (s.is_active && statusFilter === 'active') ||
      (!s.is_active && statusFilter === 'inactive');
    const matchesSearch =
      !searchQuery ||
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.category?.name?.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const handleStatusChange = async (serviceId: string, newStatus: boolean) => {
    setTogglingId(serviceId);
    try {
      await API.patch(`services/${serviceId}/`, { is_active: newStatus });
      setServices((prev) =>
        prev.map((s) => (s.id === serviceId ? { ...s, is_active: newStatus } : s))
      );
      setTogglingId(null);
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error));
      setTogglingId(null);
    }
  };

  const handleDelete = async (serviceId: string) => {
    try {
      await API.delete(`services/${serviceId}/`);
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
      setShowDeleteConfirm(false);
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error));
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchServices();
  };

  useEffect(() => {
    fetchServices();
  }, []);

  return (
    <SafeAreaView style={styles.container} />
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <Text style={styles.headerTitle}>My Services</Text>
        <Text style={styles.headerSubtitle}>
          Manage your service listings and bookings
        </Text>
      </View>
      <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/service-create' as any)}>
        <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
        <Text style={styles.addBtnText}>Add Service</Text>
      </TouchableOpacity>
    </View>

    {loading && !refreshing ? (
      <View style={styles.centerLoading}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.centerText}>Loading services...</Text>
      </View>
    ) : (
      <FlatList
        data={filteredServices}
        keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
        refreshing={refreshing}
        onRefresh={onRefresh}
        removeEndListeners={true}
        inverted
        style={styles.list}
        contentContainerStyle={styles.content}
        scrollEventThrottle={16}
        horizontal={false}
      >
        {filteredServices.map((service: any, i: number) => (
          <View
            key={service.id}
            style={[
              styles.serviceCard,
              service.is_active && styles.serviceCardActive,
            ]}
          >
            <View style={styles.serviceHeader}>
              <View style={styles.serviceInfo}>
                <Text style={styles.serviceTitle}>{service.title}</Text>
                <Text style={styles.serviceCategory}>
                  {service.category?.name || 'General'}
                </Text>
              </View>
              <View style={styles.serviceStatus}>
                {service.is_active ? (
                  <Text style={styles.statusActive}>Active</Text>
                ) : (
                  <Text style={styles.statusInactive}>Inactive</Text>
                )}
              </View>
            </View>

            <View style={styles.serviceDetails}>
              <Text style={styles.servicePrice}>
                Starting from {formatPrice(service.price)} per session
              </Text>
              <Text style={styles.serviceDesc}>
                {service.short_description || 'No description available'}
              </Text>
            </View>

            <View style={styles.serviceActions}>
              {!service.is_active ? (
                <TouchableOpacity
                  style={styles.reactivateBtn}
                  onPress={() => handleStatusChange(service.id, true)}
                >
                  <Text style={styles.reactivateBtnText}>Reactivate</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.deactivateBtn}
                  onPress={() => handleStatusChange(service.id, false)}
                >
                  <Text style={styles.deactivateBtnText}>Deactivate</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.moreBtn}
                onPress={() => setTogglingId(service.id)}
              >
                <Ionicons name="ellipsis-horizontal" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            {togglingId === service.id && (
              <Modal
                visible={true}
                animationType="fade"
                transparent={false}
                openOnFocus={false}
                onRequestClose={() => setTogglingId(null)}
              >
                <View style={styles.deleteModal}>
                  <Text style={styles.deleteModalTitle}>Deactivate Service</Text>
                  <Text style={styles.deleteModalDesc}>
                    Are you sure you want to deactivate "{service.title}"? This will stop new bookings.
                  </Text>
                  <View style={styles.deleteModalActions}>
                    <TouchableOpacity
                      style={styles.deleteModalCancel}
                      onPress={() => setTogglingId(null)}
                    >
                      <Text style={styles.deleteModalCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteModalDelete}
                      onPress={() => {
                        handleDelete(service.id);
                        setTogglingId(null);
                      }}
                    >
                      <Text style={styles.deleteModalDeleteText}>Deactivate</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>
            )}

            <View style={styles.serviceBottom}>
              <View style={styles.bottomInfo}>
                <Ionicons name="star" size={12} color={Colors.accent} />
                <Text style={styles.bottomRating}>
                  {service.average_rating > 0 ? Number(service.average_rating).toFixed(1) : 'NEW'}
                </Text>
                <Text style={styles.bottomReviews}>
                  {service.total_reviews || 0} reviews
                </Text>
              </View>
              <View style={styles.bottomArrow}>
                <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
              </View>
            </View>
          </View>
        ))}
      </FlatList>
    )}
  );
}

const getStyles = () => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerLeft: {},
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  centerText: {
    color: Colors.textSecondary,
    marginTop: 8,
  },
  list: {
    gap: Spacing.md,
  },
  content: {
    gap: Spacing.md,
  },
  serviceCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    elevation: 1,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  serviceInfo: {},
  serviceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  serviceCategory: {
    fontSize: 10,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  serviceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusActive: {
    color: Colors.emerald,
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statusInactive: {
    color: Colors.rose,
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  serviceDetails: {
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 4,
  },
  serviceDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  serviceActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    paddingTop: 0,
  },
  reactivateBtn: {
    backgroundColor: `rgba(${Math.floor(16)}, ${Math.floor(185)}, ${Math.floor(129)}, 0.1)`,
    borderColor: `rgba(${Math.floor(16)}, ${Math.floor(185)}, ${Math.floor(129)}, 0.3)`,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
  },
  reactivateBtnText: {
    color: Colors.emerald,
    fontSize: 10,
    fontWeight: '600',
  },
  deactivateBtn: {
    backgroundColor: `rgba(${Math.floor(239)}, ${Math.floor(68)}, ${Math.floor(68)}, 0.1)`,
    borderColor: `rgba(${Math.floor(239)}, ${Math.floor(68)}, ${Math.floor(68)}, 0.3)`,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
  },
  deactivateBtnText: {
    color: Colors.rose,
    fontSize: 10,
    fontWeight: '600',
  },
  moreBtn: {
    padding: 6,
  },
  deleteModal: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 24,
    marginHorizontal: 20,
  },
  deleteModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  deleteModalDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 20,
    textAlign: 'center',
  },
  deleteModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  deleteModalCancel: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  deleteModalCancelText: {
    color: Colors.text,
    fontSize: 11,
  },
  deleteModalDelete: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    backgroundColor: Colors.rose,
  },
  deleteModalDeleteText: {
    color: '#ffffff',
    fontSize: 11,
  },
  serviceBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  bottomInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bottomRating: {
    fontSize: 11,
    color: Colors.accent,
    fontWeight: '500',
  },
  bottomReviews: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  bottomArrow: {},
});")