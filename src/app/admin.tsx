import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { Colors, formatPrice } from '../constants/theme';
import { useAuth } from '../lib/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCOUNT_KEY = 'platform_payment_account';

export default function AdminScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const styles = getStyles();

  const [bankName, setBankName] = useState('Guaranty Trust Bank');
  const [accountNumber, setAccountNumber] = useState('0123456789');
  const [accountName, setAccountName] = useState('Taskify Platform');
  const [saving, setSaving] = useState(false);
  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [pendingDisbursals, setPendingDisbursals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBnfAdmin, setIsBnfAdmin] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('bnf_admin').then(v => setIsBnfAdmin(v === 'true'));
    loadAccount();
    loadPending();
  }, []);

  const loadAccount = async () => {
    try {
      const saved = await AsyncStorage.getItem(ACCOUNT_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        setBankName(data.bankName || bankName);
        setAccountNumber(data.accountNumber || accountNumber);
        setAccountName(data.accountName || accountName);
      }
    } catch {}
  };

  const saveAccount = async () => {
    setSaving(true);
    try {
      await AsyncStorage.setItem(
        ACCOUNT_KEY,
        JSON.stringify({ bankName, accountNumber, accountName })
      );
      // Optionally sync to backend
      await API.post('payments/platform-account/', { bankName, accountNumber, accountName }).catch(() => {});
      Alert.alert('Saved', 'Platform payment details updated.');
    } catch (e: any) {
      Alert.alert('Error', getApiErrorMessage(e, 'Failed to save.'));
    } finally {
      setSaving(false);
    }
  };

  const loadPending = async () => {
    setLoading(true);
    try {
      // These endpoints may need to be implemented on the backend
      const [payRes, disbRes] = await Promise.all([
        API.get('admin/pending-payments/').catch(() => ({ data: [] })),
        API.get('admin/pending-disbursals/').catch(() => ({ data: [] })),
      ]);
      setPendingPayments(payRes.data || []);
      setPendingDisbursals(disbRes.data || []);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  const confirmPayment = async (bookingId: number) => {
    try {
      await API.post(`admin/confirm-payment/${bookingId}/`);
      Alert.alert('Confirmed', 'Payment marked as confirmed.');
      loadPending();
    } catch (e: any) {
      Alert.alert('Error', getApiErrorMessage(e, 'Failed to confirm.'));
    }
  };

  const markDisbursed = async (bookingId: number) => {
    try {
      await API.post(`admin/mark-disbursed/${bookingId}/`);
      Alert.alert('Done', 'Marked as disbursed.');
      loadPending();
    } catch (e: any) {
      Alert.alert('Error', getApiErrorMessage(e, 'Failed.'));
    }
  };

  // Check admin access based on user role
  // User roles: 'CUSTOMER' | 'PROVIDER' | 'ADMIN'
  const isStaffOrAdmin = user?.role === 'ADMIN';
  const hasAdminAccess = isBnfAdmin || isStaffOrAdmin;

  if (!hasAdminAccess) {
    return (
      <View style={styles.center}>
        <Text style={styles.denied}>Admin access required.</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={22} color={Colors.text} />
        <Text style={styles.backText}>Admin</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Platform Payment Account</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Bank Name</Text>
        <TextInput style={styles.input} value={bankName} onChangeText={setBankName} />
        <Text style={styles.label}>Account Number</Text>
        <TextInput style={styles.input} value={accountNumber} onChangeText={setAccountNumber} keyboardType="number-pad" />
        <Text style={styles.label}>Account Name</Text>
        <TextInput style={styles.input} value={accountName} onChangeText={setAccountName} />
        <TouchableOpacity style={styles.btn} onPress={saveAccount} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Details</Text>}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Pending Payment Confirmations</Text>
      {loading ? (
        <ActivityIndicator color={Colors.primary} />
      ) : pendingPayments.length === 0 ? (
        <Text style={styles.empty}>No pending payments</Text>
      ) : (
        pendingPayments.map((p) => (
          <View key={p.id} style={styles.item}>
            <Text style={styles.itemTitle}>Booking #{p.id} — {formatPrice(p.price)}</Text>
            <Text style={styles.itemSub}>{p.customer_name || 'Customer'}</Text>
            <TouchableOpacity style={styles.smallBtn} onPress={() => confirmPayment(p.id)}>
              <Text style={styles.smallBtnText}>Confirm Payment</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Pending Disbursals</Text>
      {pendingDisbursals.length === 0 ? (
        <Text style={styles.empty}>No pending disbursals</Text>
      ) : (
        pendingDisbursals.map((d) => (
          <View key={d.id} style={styles.item}>
            <Text style={styles.itemTitle}>Booking #{d.id} — {formatPrice(d.price)}</Text>
            <Text style={styles.itemSub}>Provider: {d.provider_name || '—'} | Acc: {d.provider_account || 'Not set'}</Text>
            <TouchableOpacity style={styles.smallBtn} onPress={() => markDisbursed(d.id)}>
              <Text style={styles.smallBtnText}>Mark Disbursed</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    content: { padding: 16, paddingBottom: 40 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    denied: { fontSize: 16, color: Colors.text, marginBottom: 12 },
    link: { color: Colors.primary, fontSize: 15 },
    back: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    backText: { fontSize: 18, fontWeight: '700', color: Colors.text, marginLeft: 8 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 20, marginBottom: 8 },
    card: { backgroundColor: Colors.card, borderRadius: 12, padding: 16 },
    label: { fontSize: 13, color: Colors.textSecondary, marginTop: 10 },
    input: {
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 8,
      padding: 12,
      marginTop: 4,
      color: Colors.text,
      backgroundColor: Colors.background,
    },
    btn: { backgroundColor: Colors.primary, padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 16 },
    btnText: { color: '#fff', fontWeight: '700' },
    empty: { color: Colors.textMuted, fontStyle: 'italic' },
    item: { backgroundColor: Colors.card, borderRadius: 10, padding: 12, marginBottom: 8 },
    itemTitle: { fontWeight: '600', color: Colors.text },
    itemSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
    smallBtn: { backgroundColor: Colors.emerald, padding: 8, borderRadius: 8, alignSelf: 'flex-start', marginTop: 8 },
    smallBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  });
