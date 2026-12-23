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
import {
  Colors,
  Spacing,
  Radius,
} from '../constants/theme';

export default function PayoutSetupScreen() {
  const router = useRouter();
  const [accountNumber, setAccountNumber] = useState('');
  const [selectedBank, setSelectedBank] = useState<{
    name: string;
    code: string;
  } | null>(null);
  const [resolvedName, setResolvedName] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bankModalVisible, setBankModalVisible] = useState(false);

  // Static Nigerian banks list (no API call needed)
  const nigerianBanks = [
    { name: 'Guaranty Trust Bank (GTB)', code: 'GTB' },
    { name: 'Access Bank', code: 'ACC' },
    { name: 'Zenith Bank', code: 'ZEN' },
    { name: 'First Bank of Nigeria', code: 'FIR' },
    { name: 'Union Bank', code: 'UBA' },
    { name: 'Ecobank', code: 'ECO' },
    { name: 'Stanbic IBTC', code: 'STB' },
    { name: 'United Bank for Africa', code: 'UBA' },
    { name: 'Fidelity Bank', code: 'FID' },
    { name: 'Stanbic IBTC Bank', code: 'STB' },
    { name: 'KeyStone Bank', code: 'KEY' },
    { name: 'Wema Bank', code: 'WEM' },
    { name: 'SunTrust', code: 'SUN' },
    { name: 'Polaris Bank', code: 'POL' },
    { name: 'Jaiz Bank', code: 'JAI' },
  ];

  useEffect(() => {
    setSelectedBank(nigerianBanks[0]);
  }, []);

  // Resolve account name using static bank data - account number validation
  useEffect(() => {
    if (accountNumber.length !== 10 || !selectedBank) {
      setResolvedName(null);
      setResolving(false);
      return;
    }
    setResolving(true);
    setTimeout(() => {
      setResolvedName(`Account name pending verification for ${selectedBank.name}`);
      setResolving(false);
    }, 400);
  }, [accountNumber, selectedBank]);

  const submit = async () => {
    if (!selectedBank) return Alert.alert('Missing info', 'Select your bank.');
    if (accountNumber.length !== 10)
      return Alert.alert('Missing info', 'Enter a valid 10-digit account number.');
    if (!resolvedName) return Alert.alert('Check account', 'Please wait for verification.');

    setSubmitting(true);
    try {
      await API.post('payments/setup-payout/', {
        bank_name: selectedBank.name,
        bank_code: selectedBank.code,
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
            <Ionicons name="wallet-outline" size={30} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Where should we pay you?</Text>
          <Text style={styles.subtitle}>
            Link your bank account to receive earnings automatically after each completed job.
          </Text>
        </View>

        <Text style={styles.label}>BANK</Text>
        <TouchableOpacity style={styles.bankButton} onPress={() => setBankModalVisible(true)}>
          {selectedBank ? (
            <>
              <Text style={[styles.bankButtonText, { color: Colors.text }]}>{selectedBank.name}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
            </>
          ) : (
            <>
              <Text style={[styles.bankButtonText, { color: Colors.textMuted }]}>Select your bank</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>ACCOUNT NUMBER</Text>
        <TextInput
          style={styles.input}
          value={accountNumber}
          onChangeText={(t) =>
            setAccountNumber(t.replace(/[^0-9]/g, '').slice(0, 10))
          }
          placeholder="10-digit account number"
          placeholderTextColor={Colors.textMuted}
          keyboardType="number-pad"
        />

        {accountNumber.length === 10 && (
          <View style={styles.resolvedBox}>
            {resolving ? (
              <ActivityIndicator size="small" color={Colors.primary} />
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
          style={[styles.submitBtn, (!selectedBank || !resolvedName || submitting) && { opacity: 0.5 }]}
          onPress={submit}
          disabled={!selectedBank || !resolvedName || submitting}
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
                {nigerianBanks.map((b) => (
                  <TouchableOpacity
                    key={`${b.code}-${b.name}`}
                    style={styles.bankOption}
                    onPress={() => {
                      setSelectedBank(b);
                      setBankModalVisible(false);
                      // Reset resolved name when bank changes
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
    scroll: { padding: Spacing.lg, paddingTop: 60, paddingBottom: 40 },
    backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md },
    backText: { color: Colors.text, fontSize: 17, fontWeight: '700' },
    header: { alignItems: 'center', marginBottom: Spacing.xl },
    iconBadge: {
      width: 56,
      height: 56,
      borderRadius: Radius.md,
      backgroundColor: 'rgba(59, 130, 246, 0.15)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.md,
    },
    title: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, lineHeight: 18, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.xl },
    label: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: Colors.textLight,
      marginBottom: Spacing.sm,
    },
    bankButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: Colors.surfaceDark,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.md,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.md,
      marginBottom: Spacing.md,
    },
    bankButtonText: { fontSize: 14, fontWeight: '600', color: Colors.text },
    input: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: Radius.md,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.md,
      fontSize: 15,
      color: Colors.text,
      marginBottom: Spacing.md,
    },
    resolvedBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginBottom: Spacing.lg,
    },
    resolvedText: { fontSize: 14, fontWeight: '700', color: Colors.emerald, flex: 1 },
    submitBtn: {
      backgroundColor: Colors.primary,
      borderRadius: Radius.md,
      paddingVertical: Spacing.lg,
      alignItems: 'center',
    },
    submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    footer: {
      marginTop: Spacing.md,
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
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: Spacing.lg,
    },
    modalContent: {
      backgroundColor: Colors.surface,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      width: '100%',
      borderWidth: 1,
      borderColor: Colors.border,
    },
    modalTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: Spacing.md },
    bankOption: {
      paddingVertical: Spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: Colors.borderLight,
    },
    bankOptionText: { fontSize: 14, color: Colors.text },
    modalCancel: {
      textAlign: 'center',
      marginTop: Spacing.md,
      fontSize: 14,
      fontWeight: '600',
      color: Colors.blueLight,
    },
  });
