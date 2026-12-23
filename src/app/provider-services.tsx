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
} from 'react-native';
import { useRouter } from 'expo-router';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const token = await tokenStorage.getAccessToken();
      if (!token) {
        router.replace('/login');
        return;
      }
      const res = await API.get('services/?mine=true');
      setServices(res.data || []);
    } catch (error) {
      console.warn('Error fetching services:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchServices();
  };

  const handleToggleStatus = async (service: any) => {
    setTogglingId(service.id);
    const updatedStatus = !service.is_active;
    try {
      await API.patch(`services/${service.id}/`, { is_active: updatedStatus });
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, is_active: updatedStatus } : s))
      );
      Alert.alert('Success', `Service marked as ${updatedStatus ? 'Active' : 'Inactive'}`);
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to update service status'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      await API.delete(`services/${deletingId}/`);
      setServices((prev) => prev.filter((s) => s.id !== deletingId));
      Alert.alert('Success', 'Service deleted successfully');
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to delete service'));
    } finally {
      setIsDeleting(false);
      setDeletingId(null);
    }
  };

  const filteredServices = services.filter((service) => {
    const matchesSearch =
      service.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.category?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'ACTIVE'
        ? service.is_active
        : !service.is_active;

    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: services.length,
    active: services.filter((s) => s.is_active).length,
    avgPrice:
      services.length > 0
        ? Math.round(services.reduce((acc, curr) => acc + Number(curr.price || 0), 0) / services.length)
        : 0,
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>My Services</Text>
          <Text style={styles.headerSubtitle}>List, edit, and control your offerings</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/service-create' as any)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total Listed</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: Colors.emerald }]}>{stats.active}</Text>
          <Text style={styles.statLabel}>Active Now</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: Colors.blueLight }]}>
            {formatPrice(stats.avgPrice)}
          </Text>
          <Text style={styles.statLabel}>Avg. Price</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search services..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Status Filter */}
      <View style={styles.filterRow}>
        {['ALL', 'ACTIVE', 'INACTIVE'].map((status) => (
          <TouchableOpacity
            key={status}
            onPress={() => setStatusFilter(status)}
            style={[styles.filterBtn, statusFilter === status && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, statusFilter === status && styles.filterTextActive]}>
              {status.charAt(0) + status.slice(1).toLowerCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List */}
      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : filteredServices.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <Ionicons name="construct-outline" size={36} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>No services found</Text>
          <Text style={styles.emptySubtitle}>
            {searchQuery || statusFilter !== 'ALL'
              ? 'Try clearing your search or filter.'
              : "You haven't listed any services yet."}
          </Text>
          <TouchableOpacity style={styles.addFirstBtn} onPress={() => router.push('/service-create' as any)}>
            <Text style={styles.addFirstText}>Add Your First Service</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredServices}
          keyExtractor={(item: any) => item.id?.toString() || Math.random().toString()}
          renderItem={({ item }) => (
            <View style={styles.serviceCard}>
              <View style={styles.serviceHeader}>
                <View style={styles.serviceTitleRow}>
                  <Text style={styles.serviceTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>{item.category?.name || 'General'}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    item.is_active ? styles.statusActive : styles.statusInactive,
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: item.is_active ? Colors.emerald : Colors.textMuted },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: item.is_active ? Colors.emerald : Colors.textSecondary },
                    ]}
                  >
                    {item.is_active ? 'Active' : 'Paused'}
                  </Text>
                </View>
              </View>

              <Text style={styles.serviceDesc} numberOfLines={2}>
                {item.description || 'No detailed description provided.'}
              </Text>

              <Text style={styles.servicePrice}>{formatPrice(item.price)}</Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, item.is_active ? styles.pauseBtn : styles.activateBtn]}
                  onPress={() => handleToggleStatus(item)}
                  disabled={togglingId === item.id}
                >
                  {togglingId === item.id ? (
                    <ActivityIndicator color={item.is_active ? Colors.amber : Colors.emerald} size="small" />
                  ) : (
                    <Text style={[styles.actionBtnText, { color: item.is_active ? Colors.amber : Colors.emerald }]}>
                      {item.is_active ? 'Pause' : 'Activate'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() =>
                    router.push({
                      pathname: '/service-create' as any,
                      params: { id: item.id.toString() },
                    })
                  }
                >
                  <Text style={[styles.actionBtnText, { color: Colors.textLight }]}>Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => setDeletingId(item.id)}
                >
                  <Text style={[styles.actionBtnText, { color: Colors.rose }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal animationType="fade" transparent visible={!!deletingId}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIcon}>
              <Ionicons name="trash-outline" size={24} color={Colors.rose} />
            </View>
            <Text style={styles.modalTitle}>Delete Service</Text>
            <Text style={styles.modalSubtitle}>
              Are you sure you want to remove this service? Customers will no longer be able to find or book it.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setDeletingId(null)} disabled={isDeleting}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleDeleteConfirm} disabled={isDeleting}>
                <Text style={styles.confirmBtnText}>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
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
  headerCenter: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  headerSubtitle: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 8 },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 16, fontWeight: '800', color: Colors.text },
  statLabel: { fontSize: 10, color: Colors.textSecondary, marginTop: 2 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, color: Colors.text, fontSize: 13 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  filterBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
  },
  filterBtnActive: { backgroundColor: Colors.blue, borderColor: Colors.blueLight },
  filterText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
  emptySubtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  addFirstBtn: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 14,
  },
  addFirstText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  listContainer: { padding: 16, gap: 12, paddingBottom: 40 },
  serviceCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 8 },
  serviceTitle: { fontSize: 15, fontWeight: 'bold', color: Colors.text, flexShrink: 1 },
  catBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderColor: 'rgba(37, 99, 235, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catBadgeText: { fontSize: 9, color: Colors.blueLight, fontWeight: '600' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusActive: {
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
    borderWidth: 1,
  },
  statusInactive: {
    backgroundColor: 'rgba(100, 116, 139, 0.1)',
    borderColor: 'rgba(100, 116, 139, 0.3)',
    borderWidth: 1,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: '700' },
  serviceDesc: { fontSize: 12, color: Colors.textSecondary, lineHeight: 16, marginBottom: 8 },
  servicePrice: { fontSize: 16, fontWeight: '800', color: Colors.emerald, marginBottom: 10 },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pauseBtn: {
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  activateBtn: {
    backgroundColor: 'rgba(52, 211, 153, 0.08)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
  },
  editBtn: {
    backgroundColor: Colors.surfaceDark,
    borderColor: Colors.border,
  },
  deleteBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  actionBtnText: { fontSize: 11, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: Colors.slate900,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
  },
  modalIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 6 },
  modalSubtitle: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18, marginBottom: 20 },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtnText: { color: Colors.textLight, fontWeight: '600', fontSize: 13 },
  confirmBtn: {
    flex: 1,
    backgroundColor: Colors.rose,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
});