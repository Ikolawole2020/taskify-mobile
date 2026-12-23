import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';

const SUPPORT_EMAIL = 'vtech.helpyou@gmail.com';

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: '1. About BookNfix',
    body: [
      'BookNfix is a digital marketplace that connects customers with local service providers ("artisans", "providers") for home and business services. We provide the platform for discovery, booking, communication, and payment — the services themselves are performed by independent providers.',
      'BookNfix is not the employer of any provider. Providers are independent contractors responsible for the quality and safety of the work they perform.',
    ],
  },
  {
    title: '2. Accounts & Eligibility',
    body: [
      'You must be at least 18 years old to create an account. You agree to provide accurate, current information during registration and to keep it up to date.',
      'You are responsible for safeguarding your login credentials and for all activity under your account. Report unauthorized access to ' + SUPPORT_EMAIL + '.',
      'Providers may be required to submit identity documents for verification. Accounts that fail verification or violate these terms may be suspended or removed.',
    ],
  },
  {
    title: '3. Payments & Platform Fee',
    body: [
      'Payment is made via bank transfer to the platform account at the time of booking. A booking is confirmed once the admin verifies payment.',
      '**Platform fee:** BookNfix charges a service fee of **10% of the total value of each successfully rendered service**. The remaining **90%** is paid out to the provider.',
      'Funds are held by BookNfix after payment and are released to the provider once the job is confirmed as completed (see Section 5). The 10% platform fee is retained by BookNfix from each completed transaction.',
    ],
  },
  {
    title: '4. Booking & Cancellation',
    body: [
      'Customers may cancel a booking while it is still pending or accepted, directly from the Bookings tab.',
      'If a customer cancels a paid booking, held funds are reviewed by our team and may be refunded where appropriate. Cancellations after a provider has commenced work may not qualify for a full refund.',
      'Providers who repeatedly accept then decline bookings, or fail to show up, may have their accounts suspended.',
    ],
  },
  {
    title: '5. Job Completion & Automatic Confirmation',
    body: [
      'When a provider marks a job as completed, the customer receives a notification and must confirm completion in the app.',
      '**Automatic confirmation:** If the customer does not confirm or dispute a completed job within **48 hours**, the booking will be automatically marked as completed and payment released to the provider.',
      'Customers who believe a job was not properly completed must open a dispute BEFORE the 48-hour window expires, from the booking detail screen.',
    ],
  },
  {
    title: '6. Disputes & Refunds',
    body: [
      'Either party may open a dispute on an active or completed booking. Disputes are reviewed by the BookNfix team and we may contact both parties using their account details.',
      'Where a dispute is resolved in the customer\u2019s favour, held payment may be refunded in part or full. Where resolved in the provider\u2019s favour, payment is released to the provider.',
      'For any issue contact us first at ' + SUPPORT_EMAIL + ' — we usually respond within 24 hours.',
    ],
  },
  {
    title: '7. Provider Obligations',
    body: [
      'Providers agree to: (a) perform services safely, professionally and lawfully; (b) honour accepted bookings; (c) keep availability, pricing and profile information accurate; (d) not request or accept payment outside the BookNfix platform.',
      'Misrepresentation of skills, qualifications or identity may result in permanent removal from the platform.',
    ],
  },
  {
    title: '8. Prohibited Conduct',
    body: [
      'Users may not: circumvent the platform\u2019s payment system; harass, threaten or abuse other users; post false or misleading content; use the platform for unlawful purposes; or interfere with the operation of the service.',
      'Violation of these rules may result in immediate account termination without refund.',
    ],
  },
  {
    title: '9. Limitation of Liability',
    body: [
      'BookNfix provides the platform "as is" and does not guarantee the quality, safety or legality of services offered by providers. Work-quality disputes are handled through our dispute process (Section 6).',
      'To the maximum extent permitted by law, BookNfix\u2019s total liability arising from any booking shall not exceed the platform fee charged on that booking.',
    ],
  },
  {
    title: '10. Changes & Contact',
    body: [
      'We may update these terms from time to time. Continued use of the app after changes are published constitutes acceptance of the updated terms.',
      'Questions about these terms: ' + SUPPORT_EMAIL,
    ],
  },
];

/** Renders body text with simple **bold** support */
function BodyText({ text }: { text: string }) {
  const styles = getStyles();
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={styles.body}>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <Text key={i} style={{ fontWeight: '700', color: Colors.text }}>
            {part.slice(2, -2)}
          </Text>
        ) : (
          <Text key={i}>{part}</Text>
        )
      )}
    </Text>
  );
}

export default function TermsScreen() {
  const styles = getStyles();
  const router = useRouter();

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile' as any))}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
          <Text style={styles.backText}>Terms & Conditions</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Ionicons name="document-text-outline" size={28} color={Colors.blue} />
          </View>
          <Text style={styles.updated}>Last updated: August 2026</Text>
        </View>

        <Text style={styles.intro}>
          These Terms & Conditions govern your use of the BookNfix mobile application.
          By creating an account or using the platform, you agree to be bound by them.
        </Text>

        {SECTIONS.map((section, i) => (
          <View key={i} style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.body.map((para, j) => (
              <BodyText key={j} text={para} />
            ))}
          </View>
        ))}

        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() => router.push('/help' as any)}
        >
          <Ionicons name="help-circle-outline" size={16} color={Colors.blueLight} />
          <Text style={styles.contactBtnText}>Questions? Visit the Help Center</Text>
        </TouchableOpacity>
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
    header: { alignItems: 'center', marginBottom: 14 },
    iconBadge: {
      width: 52,
      height: 52,
      borderRadius: 15,
      backgroundColor: 'rgba(37, 99, 235, 0.15)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    updated: { fontSize: 11 },
    intro: {
      fontSize: 13,
      lineHeight: 19,
      color: Colors.textSecondary,
      textAlign: 'center',
      marginBottom: 18,
    },
    sectionCard: {
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 14,
      padding: 16,
      marginBottom: 12,
    },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: 8 },
    body: {
      fontSize: 13,
      lineHeight: 19,
      color: Colors.textSecondary,
      marginBottom: 8,
    },
    contactBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 12,
      paddingVertical: 13,
      marginTop: 6,
      backgroundColor: Colors.surface,
    },
    contactBtnText: { fontSize: 13, fontWeight: '600', color: Colors.blueLight },
  });

