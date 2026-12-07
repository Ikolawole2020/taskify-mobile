import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, formatPrice } from '../constants/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

interface Props {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  amount: number | string;
  loading?: boolean;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
}

export default function PaymentModal({
  visible,
  onClose,
  onConfirm,
  amount,
  loading = false,
  bankName: propBank,
  accountNumber: propAccNum,
  accountName: propAccName,
}: Props) {
  const styles = getStyles();
  const [bankName, setBankName] = useState(propBank || 'Guaranty Trust Bank');
  const [accountNumber, setAccountNumber] = useState(propAccNum || '0123456789');
  const [accountName, setAccountName] = useState(propAccName || 'Taskify Platform');

  useEffect(() => {
    if (!visible) return;
    AsyncStorage.getItem('platform_payment_account').then((saved) => {
      if (saved) {
        try {
          const data = JSON.parse(saved);
          if (data.bankName) setBankName(data.bankName);
          if (data.accountNumber) setAccountNumber(data.accountNumber);
          if (data.accountName) setAccountName(data.accountName);
        } catch {}
      }
    }).catch(() => {});
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Make Payment</Text>
          <Text style={styles.subtitle}>
            Transfer the exact amount to the account below, then confirm.
          </Text>

          <View style={styles.amountBox}>
            <Text style={styles.amountLabel}>AMOUNT TO PAY</Text>
            <Text style={styles.amount}>{formatPrice(amount)}</Text>
          </View>

          <View style={styles.detailsCard}>
            <Row label="Bank" value={bankName} />
            <Row label="Account Number" value={accountNumber} mono />
            <Row label="Account Name" value={accountName} />
          </View>

          <Text style={styles.note}>
            After transferring, tap the button below. An admin will verify and confirm your payment.
          </Text>

          <TouchableOpacity
            style={[styles.confirmBtn, loading && styles.disabled]}
            onPress={onConfirm}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.confirmText}>I Have Sent the Money</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const styles = getStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, mono && styles.mono]}>{value}</Text>
    </View>
  );
}

const getStyles = () =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: Colors.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      paddingBottom: 40,
      maxHeight: '85%',
    },
    handle: {
      width: 40,
      height: 4,
      backgroundColor: Colors.textMuted,
      borderRadius: 2,
      alignSelf: 'center',
      marginBottom: 16,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: Colors.text,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 14,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 20,
    },
    amountBox: {
      backgroundColor: Colors.card,
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
      marginBottom: 16,
    },
    amountLabel: {
      fontSize: 12,
      color: Colors.textMuted,
      letterSpacing: 1,
    },
    amount: {
      fontSize: 28,
      fontWeight: '800',
      color: Colors.primary,
      marginTop: 4,
    },
    detailsCard: {
      backgroundColor: Colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: Colors.border,
    },
    rowLabel: {
      fontSize: 14,
      color: Colors.textSecondary,
    },
    rowValue: {
      fontSize: 15,
      fontWeight: '600',
      color: Colors.text,
    },
    mono: {
      fontFamily: 'monospace',
    },
    note: {
      fontSize: 13,
      color: Colors.textMuted,
      textAlign: 'center',
      marginBottom: 20,
      lineHeight: 18,
    },
    confirmBtn: {
      backgroundColor: Colors.primary,
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
    },
    disabled: {
      opacity: 0.6,
    },
    confirmText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '700',
    },
    cancelBtn: {
      padding: 12,
      alignItems: 'center',
      marginTop: 8,
    },
    cancelText: {
      color: Colors.textSecondary,
      fontSize: 15,
    },
  });
