import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  SafeAreaView,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Colors, formatPrice, Spacing, Radius } from '../constants/theme';

const FILTERS = ['ALL', 'ACTIVE', 'INACTIVE'];

export default function ProviderServicesScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user } = useAuth();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingId, setTogglingId] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const fetchServices = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await API.get('services/?mine=true');
      setServices(Array.isArray(res.data) ? res.data : []);
    } catch (error: any) {
      console.warn('Error loading services:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  useFocusEffect(
    useCallback(() => {
      fetchServices(false);
    }, [fetchServices])
  );

  const filteredServices = useMemo(() => {
    return services.filter((s: any) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && s.is_active) ||
        (statusFilter === 'INACTIVE' && !s.is_active);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        String(s.title || '').toLowerCase().includes(q) ||
        String(s.description || '').toLowerCase().includes(q) ||
        String(s.category?.name || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [services, statusFilter, searchQuery]);

  const handleToggleStatus = async (service: any) => {
    const newStatus = !service.is_active;
    setTogglingId(service.id);
    try {
      await API.patch(`services/${service.id}/`, { is_active: newStatus });
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, is_active: newStatus } : s))
      );
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to update service status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setBusy(true);
    try {
      await API.delete(`services/${deletingId}/`);
      setServices((prev) => prev.filter((s) => s.id !== deletingId));
      setDeletingId(null);
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to delete service.'));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = (service: any) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${service.title}"?`)) {
        setDeletingId(service.id);
        handleDelete();
      }
    } else {
      Alert.alert('Delete Service', `Are you sure you want to delete "${service.title}"?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => { setDeletingId(service.id); handleDelete(); } },
      ]);
    }
  };

  if (user && user.role !== 'PROVIDER') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerLoading}>
          <Text style={styles.centerText}>Only providers can manage services.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Services</Text>
          <Text style={styles.headerSubtitle}>Manage your service listings</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/service-create' as any)}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add Service</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Search your services..."
        placeholderTextColor={Colors.textMuted}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setStatusFilter(f)}
            style={[styles.filterChip, statusFilter === f && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, statusFilter === f && styles.filterTextActive]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.centerText}>Loading services...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredServices}
          keyExtractor={(item: any) => String(item.id)}
          renderItem={({ item }: { item: any }) => (
            <View style={styles.serviceCard}>
              <View style={styles.serviceTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceTitle}>{item.title}</Text>
                  <Text style={styles.serviceCategory}>
                    {item.category?.name || 'General'} · {formatPrice(item.price)}
                  </Text>
                </View>
                <View style={[styles.statusPill, item.is_active ? styles.statusActive : styles.statusInactive]}>
                  <Text style={[styles.statusText, item.is_active ? styles.statusActiveText : styles.statusInactiveText]}>
                    {item.is_active ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
              {!!item.description && (
                <Text style={styles.serviceDesc} numberOfLines={2}>{item.description}</Text>
              )}
              <View style={styles.serviceActions}>
                <TouchableOpacity
                  disabled={togglingId === item.id}
                  style={styles.actionBtn}
                  onPress={() => handleToggleStatus(item)}
                >
                  <Text style={styles.actionBtnText}>
                    {togglingId === item.id ? '...' : item.is_active ? 'Deactivate' : 'Reactivate'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => router.push({ pathname: '/service-create' as any, params: { id: String(item.id) } })}
                >
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDelete(item)}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchServices(false); }} />}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="briefcase-outline" size={36} color={Colors.textMuted} />
              <Text style={styles.centerText}>No services found.</Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/service-create' as any)}>
                <Text style={styles.addBtnText}>Create your first service</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <Modal visible={!!deletingId && busy} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: Spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.text },
  headerSubtitle: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 9 },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  searchInput: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 10, color: Colors.text, fontSize: 14, marginBottom: Spacing.md },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: Spacing.md },
  filterChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  filterTextActive: { color: '#fff' },
  centerLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  centerText: { color: Colors.textSecondary, fontSize: 13, marginTop: 8, textAlign: 'center' },
  listContent: { gap: Spacing.md, paddingBottom: Spacing.xxl },
  serviceCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.md },
  serviceTop: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  serviceTitle: { fontSize: 15, fontWeight: '800', color: Colors.text },
  serviceCategory: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  statusPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  statusActive: { backgroundColor: 'rgba(16,185,129,0.15)' },
  statusInactive: { backgroundColor: 'rgba(148,163,184,0.15)' },
  statusText: { fontSize: 10, fontWeight: '700' },
  statusActiveText: { color: Colors.success },
  statusInactiveText: { color: Colors.textMuted },
  serviceDesc: { fontSize: 12, color: Colors.textSecondary, marginTop: 10, lineHeight: 18 },
  serviceActions: { flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' },
  actionBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border },
  actionBtnText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  editBtn: { borderColor: Colors.primary },
  editBtnText: { color: Colors.primary, fontSize: 12, fontWeight: '700' },
  deleteBtn: { padding: 9, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
});
