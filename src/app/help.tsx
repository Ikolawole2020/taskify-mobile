import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Linking,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';

const SUPPORT_EMAIL = 'vtech.helpyou@gmail.com';

const FAQS: { q: string; a: string }[] = [
  {
    q: 'How do I book a service?',
    a: 'Browse the Home tab or search for a service, open it, pick a date, time and location, then confirm your booking. The provider will accept or decline your request.',
  },
  {
    q: 'How do I pay for a service?',
    a: 'After booking, you will receive the platform bank account details. Make a bank transfer to that account using the reference provided, then tap "I Have Sent the Money" in the app. An admin will verify and confirm your payment.',
  },
  {
    q: 'When does the provider get paid?',
    a: 'Once the provider marks the job complete and you confirm it. If you don\u2019t respond within 48 hours of completion, the job is auto-confirmed and the provider is paid.',
  },
  {
    q: 'How do I become a service provider?',
    a: 'Register with a PROVIDER account, complete your profile, add your services, and submit an ID document for verification. Verified providers get a badge and more customer trust.',
  },
];

export default function HelpCenterScreen() {
  const styles = getStyles();
  const router = useRouter();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const emailSupport = () => {
    Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('BookNfix Support Request')}`
    ).catch(() => {});
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile' as any))}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Ionicons name="help-circle-outline" size={30} color={Colors.blue} />
          </View>
          <Text style={styles.title}>Help Center</Text>
          <Text style={styles.subtitle}>
            Answers to common questions about using BookNfix
          </Text>
        </View>

        {/* Contact */}
        <TouchableOpacity style={[styles.card, styles.contactCard]} onPress={emailSupport}>
          <View style={styles.contactIcon}>
            <Ionicons name="mail-outline" size={20} color={Colors.emerald} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.contactTitle}>Contact Support</Text>
            <Text style={styles.contactEmail}>{SUPPORT_EMAIL}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
        </TouchableOpacity>

        {/* Q&A */}
        <Text style={styles.sectionTitle}>FREQUENTLY ASKED QUESTIONS</Text>
        {FAQS.map((faq, index) => (
          <FaqItem
            key={index}
            faq={faq}
            open={openIndex === index}
            onToggle={() => setOpenIndex(openIndex === index ? null : index)}
          />
        ))}

        <Text style={styles.footer}>
          Still need help? Email us at {SUPPORT_EMAIL} — we usually reply within 24 hours.
        </Text>
      </ScrollView>
    </View>
  );
}

function FaqItem({ faq, open, onToggle }: any) {
  const styles = getStyles();
  return (
    <TouchableOpacity style={styles.faqCard} onPress={onToggle} activeOpacity={0.8}>
      <View style={styles.faqHeader}>
        <Text style={[styles.faqQuestion, open && { color: Colors.blueLight }]}>{faq.q}</Text>
        <Ionicons name={open ? 'remove' : 'add'} size={18} color={Colors.textMuted} />
      </View>
      {open && <Text style={styles.faqAnswer}>{faq.a}</Text>}
    </TouchableOpacity>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  backText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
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
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  subtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18 },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  appearanceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  appearanceLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.text },
  contactCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  contactEmail: { fontSize: 12, color: Colors.blueLight, marginTop: 2 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: Colors.textLight,
    marginTop: 12,
    marginBottom: 10,
  },
  faqCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  faqHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  faqQuestion: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text },
  faqAnswer: { marginTop: 10, fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
  footer: {
    marginTop: 20,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textMuted,
  },
});
