import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { Colors } from '../constants/theme';

export default function PayoutSetupScreen() {
  const styles = getStyles();
  const router = useRouter();
  const [banks, setBanks] = useState<{ name: string; code: string }[]>([]);
  const [bankModalVisible, setBankModalVisible] = useState(false);
  const [bank, setBank] = useState<{ name: string; code: string } | null>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [resolvedName, setResolvedName] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingBanks, setLoadingBanks] = useState(true);

  useEffect(() => {
    API.get('payments/banks/')
      .then((res) => setBanks(res.data.banks || []))
      .catch(() => Alert.alert('Error', 'Could not load bank list. Check your connection.'))
      .finally(() => setLoadingBanks(false));
  }, []);

  // Auto-resolve account name once a valid 10-digit NUBAN is entered
  useEffect(() => {
    if (accountNumber.length !== 10 || !bank) {
      setResolvedName(null);
      return;
    }
    setResolving(true);
    const timer = setTimeout(async () => {
      try {
        const res = await API.post('payments/resolve-account/', {
          account_number: accountNumber,
          bank_code: bank.code,
        });
        setResolvedName(res.data.account_name);
      } catch {
        setResolvedName(null);
      } finally {
        setResolving(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [accountNumber, bank]);

  const submit = async () => {
    if (!bank) return Alert.alert('Missing info', 'Select your bank.');
    if (accountNumber.length !== 10) return Alert.alert('Missing info', 'Enter a valid 10-digit account number.');
    if (!resolvedName) return Alert.alert('Check account', 'Wait for the account name to be verified.');

    setSubmitting(true);
    try {
      await API.post('payments/setup-payout/', {
        bank_name: bank.name,
        bank_code: bank.code,
        account_number: accountNumber,
      });
      Alert.alert('Success', 'Your payout account has been linked!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      Alert.alert('Error', getApiErrorMessage(error, 'Failed to link payout account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
          <Text style={styles.backText}>Payout Account</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Ionicons name="wallet-outline" size={30} color={Colors.blue} />
          </View>
          <Text style={styles.title}>Where should we pay you?</Text>
          <Text style={styles.subtitle}>
            Link your bank account to receive earnings automatically after each completed job.
          </Text>
        </View>

        <Text style={styles.label}>BANK</Text>
        <TouchableOpacity style={styles.bankButton} onPress={() => setBankModalVisible(true)}>
          {loadingBanks ? (
            <ActivityIndicator size="small" color={Colors.blueLight} />
          ) : (
            <>
              <Text style={[styles.bankButtonText, !bank && { color: Colors.textMuted }]}>
                {bank ? bank.name : 'Select your bank'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>ACCOUNT NUMBER</Text>
        <TextInput
          style={styles.input}
          value={accountNumber}
          onChangeText={(t) => setAccountNumber(t.replace(/[^0-9]/g, '').slice(0, 10))}
          placeholder="10-digit account number"
          placeholderTextColor={Colors.textMuted}
          keyboardType="number-pad"
        />

        {accountNumber.length === 10 && (
          <View style={styles.resolvedBox}>
            {resolving ? (
              <ActivityIndicator size="small" color={Colors.blueLight} />
            ) : resolvedName ? (
              <>
                <Ionicons name="checkmark-circle" size={18} color={Colors.emerald} />
                <Text style={styles.resolvedText}>{resolvedName}</Text>
              </>
            ) : (
              <>
                <Ionicons name="alert-circle" size={18} color={Colors.amber} />
                <Text style={[styles.resolvedText, { color: Colors.amber }]}>
                  Could not verify this account number
                </Text>
              </>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, (!bank || !resolvedName || submitting) && { opacity: 0.5 }]}
          onPress={submit}
          disabled={!bank || !resolvedName || submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>Link Account</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          Admin will verify your account details before processing payouts. We only store the
          last 4 digits of your account number.
        </Text>

        {/* Bank picker modal */}
        {bankModalVisible && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select your bank</Text>
              <ScrollView style={{ maxHeight: 400 }} keyboardShouldPersistTaps="handled">
                {banks.map((b, i) => (
                  <TouchableOpacity
                    key={`${b.code}-${b.name}-${i}`}
                    style={styles.bankOption}
                    onPress={() => {
                      setBank(b);
                      setBankModalVisible(false);
                      setResolvedName(null);
                    }}
                  >
                    <Text style={styles.bankOptionText}>{b.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity onPress={() => setBankModalVisible(false)}>
                <Text style={styles.modalCancel}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: { flex: 1 },
    scroll: { padding: 20, paddingTop: 60, paddingBottom: 40 },
    backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
    backText: { color: Colors.text, fontSize: 17, fontWeight: '700' },
    header: { alignItems: 'center', marginBottom: 24 },
    iconBadge: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: 'rgba(37, 99, 235, 0.15)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    title: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, lineHeight: 18, color: Colors.textSecondary, textAlign: 'center' },
    label: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: Colors.textLight,
      marginBottom: 8,
    },
    bankButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 14,
      marginBottom: 16,
    },
    bankButtonText: { fontSize: 14, fontWeight: '600', color: Colors.text },
    input: {
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: 15,
      color: Colors.text,
      marginBottom: 12,
    },
    resolvedBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 20,
    },
    resolvedText: { fontSize: 14, fontWeight: '700', color: Colors.emerald, flex: 1 },
    submitBtn: {
      backgroundColor: Colors.blue,
      borderRadius: 12,
      paddingVertical: 15,
      alignItems: 'center',
    },
    submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    footer: {
      marginTop: 16,
      textAlign: 'center',
      fontSize: 11,
      lineHeight: 16,
      color: Colors.textMuted,
    },
    modalOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 30,
    },
    modalContent: {
      backgroundColor: Colors.surface,
      borderRadius: 16,
      padding: 20,
      width: '100%',
      borderWidth: 1,
      borderColor: Colors.border,
    },
    modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 12 },
    bankOption: {
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
    },
    bankOptionText: { fontSize: 14, color: Colors.text },
    modalCancel: {
      textAlign: 'center',
      marginTop: 14,
      fontSize: 14,
      fontWeight: '600',
      color: Colors.blueLight,
    },
  });
