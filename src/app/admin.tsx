import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  RefreshControl,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API, { getApiErrorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Colors, formatPrice, Spacing, Radius } from '../constants/theme';

/** Admin flag shared with the web admin page (localStorage key `bnf_admin`). */
async function getAdminFlag(): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' && localStorage.getItem('bnf_admin') === 'true';
    }
    return (await AsyncStorage.getItem('bnf_admin')) === 'true';
  } catch {
    return false;
  }
}

export default function AdminScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<any>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [bankName, setBankName] = useState('Guaranty Trust Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('Taskify Platform');
  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [pendingDisbursals, setPendingDisbursals] = useState<any[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [accountRes, paymentsRes, disbursalsRes] = await Promise.all([
        API.get('payments/platform-account/').catch(() => ({ data: null })),
        API.get('admin/pending-payments/').catch(() => ({ data: [] })),
        API.get('admin/pending-disbursals/').catch(() => ({ data: [] })),
      ]);
      const acct = accountRes.data || {};
      if (acct.bankName) setBankName(acct.bankName);
      if (acct.accountNumber) setAccountNumber(String(acct.accountNumber));
      if (acct.accountName) setAccountName(acct.accountName);
      setPendingPayments(Array.isArray(paymentsRes.data) ? paymentsRes.data : []);
      setPendingDisbursals(Array.isArray(disbursalsRes.data) ? disbursalsRes.data : []);
    } catch (error: any) {
      setError(getApiErrorMessage(error, 'Failed to load admin data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const flag = await getAdminFlag();
      const isAdmin = flag || user?.role === 'ADMIN';
      setAllowed(isAdmin);
      setChecking(false);
      if (isAdmin) loadAll();
    })();
  }, [user, loadAll]);

  const saveAccount = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        localStorage.setItem(
          'platform_payment_account',
          JSON.stringify({ bankName, accountNumber, accountName })
        );
      } else if (Platform.OS !== 'web') {
        await AsyncStorage.setItem(
          'platform_payment_account',
          JSON.stringify({ bankName, accountNumber, accountName })
        );
      }
      await API.post('payments/platform-account/', { bankName, accountNumber, accountName });
      setMessage('Payment details saved.');
    } catch (error: any) {
      setError(getApiErrorMessage(error, 'Failed to save payment details.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmPayment = async (id: any) => {
    setBusyId(id);
    setError(null);
    try {
      await API.post(`admin/confirm-payment/${id}/`);
      setMessage(`Payment for booking #${id} confirmed.`);
      await loadAll();
    } catch (error: any) {
      const msg = getApiErrorMessage(error, 'Failed to confirm payment.');
      setError(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
    } finally {
      setBusyId(null);
    }
  };

  const markDisbursed = async (id: any) => {
    setBusyId(id);
    setError(null);
    try {
      await API.post(`admin/mark-disbursed/${id}/`);
      setMessage(`Payout for booking #${id} marked as disbursed.`);
      await loadAll();
    } catch (error: any) {
      const msg = getApiErrorMessage(error, 'Failed to mark payout as disbursed.');
      setError(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
    } finally {
      setBusyId(null);
    }
  };

  if (checking) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!allowed) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons name="shield-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.title}>Admin access required</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/login' as any)}>
            <Text style={styles.primaryBtnText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadAll(); }} />}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Admin Panel</Text>
        {!!message && <Text style={styles.successText}>{message}</Text>}
        {!!error && <Text style={styles.errorText}>{error}</Text>}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Platform Payment Account</Text>
          <Text style={styles.label}>Bank Name</Text>
          <TextInput style={styles.input} value={bankName} onChangeText={setBankName} />
          <Text style={styles.label}>Account Number</Text>
          <TextInput style={styles.input} value={accountNumber} onChangeText={setAccountNumber} />
          <Text style={styles.label}>Account Name</Text>
          <TextInput style={styles.input} value={accountName} onChangeText={setAccountName} />
          <TouchableOpacity disabled={saving} style={styles.primaryBtn} onPress={saveAccount}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Save Details</Text>}
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Pending Payment Confirmations</Text>
        {loading ? (
          <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
        ) : pendingPayments.length === 0 ? (
          <Text style={styles.mutedText}>No pending payments</Text>
        ) : (
          pendingPayments.map((p: any) => (
            <View key={String(p.id)} style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Booking #{p.id} — {formatPrice(p.price)}</Text>
                <Text style={styles.mutedText}>{p.customer_name || 'Customer'}</Text>
                {!!p.reference && <Text style={styles.mutedText}>Ref: {p.reference}</Text>}
              </View>
              <TouchableOpacity
                disabled={busyId === p.id}
                style={styles.actionBtn}
                onPress={() => confirmPayment(p.id)}
              >
                <Text style={styles.actionBtnText}>{busyId === p.id ? '...' : 'Confirm'}</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Pending Disbursals</Text>
        {pendingDisbursals.length === 0 ? (
          <Text style={styles.mutedText}>No pending disbursals</Text>
        ) : (
          pendingDisbursals.map((d: any) => (
            <View key={String(d.id)} style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Booking #{d.id} — {formatPrice(d.price)}</Text>
                <Text style={styles.mutedText}>
                  Provider: {d.provider_name || '—'} | Acc: {d.provider_account || 'Not set'}
                </Text>
              </View>
              <TouchableOpacity
                disabled={busyId === d.id}
                style={styles.actionBtn}
                onPress={() => markDisbursed(d.id)}
              >
                <Text style={styles.actionBtnText}>{busyId === d.id ? '...' : 'Mark Disbursed'}</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: 12 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.lg },
  backBtnText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  card: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.md },
  cardTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },
  label: { fontSize: 12, color: Colors.textSecondary, marginTop: 8, marginBottom: 4 },
  input: { backgroundColor: Colors.surfaceDark, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 10, color: Colors.text, fontSize: 14 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm },
  rowTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  mutedText: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  successText: { color: Colors.success, fontSize: 13, marginBottom: Spacing.sm },
  errorText: { color: Colors.error, fontSize: 13, marginBottom: Spacing.sm },
  primaryBtn: { backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 12, alignItems: 'center', marginTop: Spacing.md },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  actionBtn: { backgroundColor: Colors.success, borderRadius: Radius.md, paddingHorizontal: 12, paddingVertical: 9 },
  actionBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
