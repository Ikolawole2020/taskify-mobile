import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../constants/theme';

const faqs = [
  {
    category: 'Getting Started',
    items: [
      {
        q: 'How do I create an account?',
        a: 'Tap "Get Started" on the welcome screen or go to the Register tab. Choose whether you are a Customer (looking for services) or Provider (offering services). Verify your email to activate your account.',
      },
      {
        q: 'What is Taskifyer?',
        a: 'Taskifyer is a marketplace connecting customers with verified local service providers for home services, repairs, cleaning, tutoring, and more. Book, chat, and pay securely in one place.',
      },
      {
        q: 'How do I verify my email?',
        a: 'After registering, check your inbox for a 6-digit verification code. Enter it on the verification screen. If you did not receive it, tap "Resend code" or check your spam folder.',
      },
    ],
  },
  {
    category: 'Booking & Payments',
    items: [
      {
        q: 'How do I book a service?',
        a: 'Browse services on the Explore tab, select one, choose a date/time, enter your address, and confirm. You will be guided to pay via bank transfer. Chat unlocks instantly once booking is created.',
      },
      {
        q: 'When am I charged?',
        a: 'You initiate a bank transfer after booking. The provider only gets paid after you confirm the job is complete. Your money is held securely until then.',
      },
      {
        q: 'Can I cancel a booking?',
        a: 'Yes, customers can cancel before the provider accepts, or if the job has not started. Go to Bookings, open the booking, and tap "Cancel Booking". Refunds are processed per our policy.',
      },
      {
        q: 'What payment methods are accepted?',
        a: 'Currently, bank transfer (manual verification). You will receive platform bank details and a unique reference after booking. Admin verifies the payment within a few hours.',
      },
      {
        q: 'How does the chat work?',
        a: 'Chat is always open once a booking exists — no payment gating. Use it to coordinate timing, share details, or ask questions. All messages stay on-platform for safety.',
      },
    ],
  },
  {
    category: 'For Providers',
    items: [
      {
        q: 'How do I become a provider?',
        a: 'Register as a Provider, then complete your profile: add bio, experience, city, and bank details for payouts. Submit verification documents (ID, certifications). Admin reviews within 24-48 hours.',
      },
      {
        q: 'How do I get paid?',
        a: 'After completing a job, the customer confirms completion. Payout is initiated to your registered bank account. Processing takes 1-3 business days.',
      },
      {
        q: 'Can I set my own prices?',
        a: 'Yes. When creating a service, you set the price and duration. You can also offer multiple services at different price points.',
      },
      {
        q: 'What are the provider requirements?',
        a: 'You must be 18+, have valid ID, and demonstrate relevant skills/experience. Some categories (electrical, plumbing) may require certifications.',
      },
    ],
  },
  {
    category: 'Safety & Trust',
    items: [
      {
        q: 'Is it safe to pay on Taskifyer?',
        a: 'Yes. Payments are held by the platform until you confirm the job is done. Never pay a provider directly outside the platform — we cannot protect off-platform transactions.',
      },
      {
        q: 'What if a provider does not show up?',
        a: 'Open a dispute from the booking screen. Our support team will investigate. If the provider is at fault, you will get a full refund.',
      },
      {
        q: 'How are providers verified?',
        a: 'Providers submit government ID, proof of address, and relevant certifications. Our team manually reviews each application. Verified providers show a green badge.',
      },
      {
        q: 'What is the caution banner in chat?',
        a: 'The ⚠️ banner reminds you to keep all payments and communication on Taskifyer. Off-platform deals void your protection and are against our Terms.',
      },
    ],
  },
  {
    category: 'Account & Support',
    items: [
      {
        q: 'How do I reset my password?',
        a: 'On the login screen, tap "Forgot password". Enter your email to receive a reset link. The link expires in 1 hour.',
      },
      {
        q: 'How do I update my profile?',
        a: 'Go to Profile tab. You can update your name, phone, profile picture, and (for providers) bio, experience, and availability.',
      },
      {
        q: 'How do I contact support?',
        a: 'Use the in-app chat on any booking, or email support@taskifyer.com. For urgent issues, open a dispute from the booking screen.',
      },
      {
        q: 'Can I delete my account?',
        a: 'Yes, go to Profile → Account Settings → Delete Account. This is irreversible. Active bookings must be resolved first.',
      },
    ],
  },
];

export default function FAQScreen() {
  const styles = getStyles();
  const [openIndex, setOpenIndex] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Frequently Asked Questions</Text>
          <Text style={styles.subtitle}>Everything you need to know about Taskifyer</Text>
        </View>

        <View style={styles.categories}>
          {faqs.map((cat, catIdx) => (
            <View key={cat.category} style={styles.category}>
              <View style={styles.categoryHeader}>
                <Ionicons name="document-text-outline" size={22} color={Colors.orange} />
                <Text style={styles.categoryTitle}>{cat.category}</Text>
              </View>
              <View style={styles.categoryContent}>
                {cat.items.map((faq, itemIdx) => {
                  const idx = `${catIdx}-${itemIdx}`;
                  const isOpen = openIndex === idx;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={styles.faqItem}
                      onPress={() => setOpenIndex(isOpen ? null : idx)}
                    >
                      <View style={styles.faqQuestion}>
                        <Text style={styles.faqQuestionText}>{faq.q}</Text>
                        <Ionicons
                          name={isOpen ? 'remove-circle' : 'add-circle'}
                          size={20}
                          color={Colors.textMuted}
                        />
                      </View>
                      {isOpen && (
                        <View style={styles.faqAnswer}>
                          <Text style={styles.faqAnswerText}>{faq.a}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Still have questions? Contact support from any booking chat or email support@taskifyer.com
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
    header: { marginBottom: Spacing.xl, paddingHorizontal: Spacing.md },
    title: { fontSize: 28, fontWeight: '800', color: Colors.text },
    subtitle: { fontSize: 14, color: Colors.textMuted, marginTop: 4 },
    categories: { gap: Spacing.lg },
    category: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg },
    categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.md },
    categoryTitle: { fontSize: 18, fontWeight: '700', color: Colors.orange },
    categoryContent: { gap: Spacing.sm },
    faqItem: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingBottom: Spacing.md },
    faqQuestion: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    faqQuestionText: { fontSize: 14, fontWeight: '600', color: Colors.text, flex: 1, paddingRight: 10 },
    faqAnswer: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: Colors.borderLight },
    faqAnswerText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },
    footer: { marginTop: Spacing.xl, alignItems: 'center', paddingHorizontal: Spacing.lg },
    footerText: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
  });