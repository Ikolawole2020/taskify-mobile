import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import API, { getApiErrorMessage } from '../lib/api';
import { Colors } from '../constants/theme';

const DOC_TYPES = ['NIN', "Driver's License", 'Passport', 'Voter Card', 'Other'];

export default function VerifyProviderScreen() {
  const styles = getStyles();
  const router = useRouter();
  const [docType, setDocType] = useState('');
  const [docUri, setDocUri] = useState<string | null>(null);
  const [docName, setDocName] = useState<string>('id_document.jpg');
  const [docMime, setDocMime] = useState<string>('image/jpeg');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Safe back: deep links / page refreshes have no history to go back to
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(tabs)/profile' as any);

  // Real document picking requires expo-document-picker.
  // We check dynamically so the app doesn't crash if it isn't installed yet.
  const pickDocument = async () => {
    try {
      const DocumentPicker = require('expo-document-picker');
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.length) {
        const asset = result.assets[0];
        setDocUri(asset.uri);
        setDocName(asset.name || (asset.mimeType === 'application/pdf' ? 'id_document.pdf' : 'id_document.jpg'));
        setDocMime(asset.mimeType || (asset.name?.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'));
      }
    } catch {
      Alert.alert(
        'Missing dependency',
        'Run: npx expo install expo-document-picker\nthen reload the app.'
      );
    }
  };

  const submit = async () => {
    if (!docType) {
      setErrorMsg('Select your ID document type first.');
      return;
    }
    if (!docUri) {
      setErrorMsg('Attach a photo or PDF of your ID document first.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      if (Platform.OS === 'web') {
        // Web: blob: URIs must be converted to a real File object —
        // RN's { uri, name, type } shape produces an empty field in browsers.
        const res = await fetch(docUri);
        const blob = await res.blob();
        formData.append('id_document', new File([blob], docName, { type: docMime }));
      } else {
        // Native: RN's file descriptor shape
        // @ts-ignore — RN FormData file shape
        formData.append('id_document', { uri: docUri, name: docName, type: docMime });
      }
      formData.append('id_document_type', docType);

      // NOTE: do NOT set Content-Type manually — RN/axios must generate it
      // with the multipart boundary, otherwise Django cannot parse the body.
      await API.post('verify-request/', formData);
      setSubmitted(true);
      if (Platform.OS !== 'web') {
        // Native: also show a dialog; web uses the inline banner below
        Alert.alert(
          'Submitted!',
          'Your document was received and is under review.',
          [{ text: 'OK', onPress: () => goBack() }]
        );
      }
    } catch (error: any) {
      setErrorMsg(getApiErrorMessage(error, 'Failed to submit verification.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <TouchableOpacity style={styles.backBtn} onPress={() => goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
          <Text style={styles.backText}>Get Verified</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Ionicons name="shield-checkmark-outline" size={30} color={Colors.emerald} />
          </View>
          <Text style={styles.title}>Identity Verification</Text>
          <Text style={styles.subtitle}>
            Verified providers get a trust badge, rank higher in search, and win more jobs.
          </Text>
        </View>

        <Text style={styles.label}>ID DOCUMENT TYPE</Text>
        <View style={styles.typeRow}>
          {DOC_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.typeChip, docType === t && styles.typeChipActive]}
              onPress={() => setDocType(t)}
            >
              <Text style={[styles.typeChipText, docType === t && styles.typeChipTextActive]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>ID DOCUMENT (IMAGE OR PDF)</Text>
        <TouchableOpacity style={styles.docButton} onPress={pickDocument}>
          <Ionicons
            name={docUri ? 'checkmark-circle' : 'cloud-upload-outline'}
            size={20}
            color={docUri ? Colors.emerald : Colors.blueLight}
          />
          <Text style={styles.docButtonText}>
            {docUri ? 'Document attached — tap to change' : 'Attach document'}
          </Text>
        </TouchableOpacity>

        {errorMsg && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={Colors.rose} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
          onPress={submit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>Submit for Review</Text>
          )}
        </TouchableOpacity>

        {submitted && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.emerald} />
            <View style={{ flex: 1 }}>
              <Text style={styles.successTitle}>Submitted!</Text>
              <Text style={styles.successText}>
                Your document was received and is under review. We&apos;ll notify you once it&apos;s
                approved.
              </Text>
            </View>
            <TouchableOpacity onPress={() => goBack()}>
              <Text style={styles.successBtn}>Done</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.footer}>
          Your document is reviewed by our team and is never shown publicly.
        </Text>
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
      backgroundColor: 'rgba(52, 211, 153, 0.15)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    title: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 6 },
    subtitle: {
      fontSize: 13,
      lineHeight: 18,
      color: Colors.textSecondary,
      textAlign: 'center',
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: Colors.textLight,
      marginBottom: 8,
    },
    typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
    typeChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    typeChipActive: { backgroundColor: Colors.blue, borderColor: Colors.blue },
    typeChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
    typeChipTextActive: { color: '#ffffff' },
    docButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: Colors.border,
      borderRadius: 12,
      paddingVertical: 22,
      marginBottom: 24,
      backgroundColor: Colors.surfaceDark,
    },
    docButtonText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
    submitBtn: {
      backgroundColor: Colors.emerald,
      borderRadius: 12,
      paddingVertical: 15,
      alignItems: 'center',
    },
    submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: 'rgba(244, 63, 94, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(244, 63, 94, 0.4)',
      borderRadius: 10,
      padding: 12,
      marginBottom: 14,
    },
    errorText: { flex: 1, color: Colors.rose, fontSize: 12, fontWeight: '600' },
    successBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: 'rgba(52, 211, 153, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(52, 211, 153, 0.4)',
      borderRadius: 12,
      padding: 14,
      marginTop: 14,
    },
    successTitle: { color: Colors.emerald, fontSize: 14, fontWeight: '800' },
    successText: { color: Colors.textSecondary, fontSize: 12, lineHeight: 16, marginTop: 2 },
    successBtn: { color: Colors.emerald, fontSize: 13, fontWeight: '800' },
    footer: {
      marginTop: 16,
      textAlign: 'center',
      fontSize: 11,
      lineHeight: 16,
      color: Colors.textMuted,
    },
  });
