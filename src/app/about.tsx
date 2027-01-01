import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../constants/theme';

export default function AboutScreen() {
  const styles = getStyles();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.hero}>
          <View style={styles.logoContainer}>
            <Ionicons name="construct" size={60} color={Colors.primary} />
          </View>
          <Text style={styles.heroTitle}>
            About <Text style={styles.heroTitleHighlight}>Taskifyer</Text>
          </Text>
          <Text style={styles.heroSubtitle}>
            The trusted marketplace connecting customers with verified local service providers.
            Book, chat, and pay securely — all in one place.
          </Text>
        </View>

        {/* Mission Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="briefcase-outline" size={24} color={Colors.orange} />
            <Text style={styles.sectionTitle}>Our Mission</Text>
          </View>
          <View style={styles.missionCard}>
            <Text style={styles.missionText}>
              Finding reliable local services should not be a gamble. Taskifyer was built to solve the
              frustration of unreliable providers, unclear pricing, and payment disputes.
            </Text>
            <Text style={styles.missionText}>
              We verify every provider, hold payments securely until the job is done, and keep all
              communication on-platform so you are always protected.
            </Text>
          </View>
        </View>

        {/* How It Works */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="flash-outline" size={24} color={Colors.orange} />
            <Text style={styles.sectionTitle}>How It Works</Text>
          </View>
          <View style={styles.stepsGrid}>
            {[
              { icon: 'search-outline' as const, title: 'Discover', desc: 'Browse verified providers and services in your area. Filter by category, price, and ratings.' },
              { icon: 'calendar-outline' as const, title: 'Book', desc: 'Select a date, time, and address. Pay securely via bank transfer. Chat unlocks instantly.' },
              { icon: 'checkmark-done-outline' as const, title: 'Complete', desc: 'Provider does the job. You confirm completion. Funds release to provider. Leave a review.' },
            ].map((step, i) => (
              <View key={i} style={styles.stepCard}>
                <View style={styles.stepIcon}>
                  <Ionicons name={step.icon} size={28} color={Colors.primary} />
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDesc}>{step.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Safety Features */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="shield-checkmark-outline" size={24} color={Colors.orange} />
            <Text style={styles.sectionTitle}>Safety First</Text>
          </View>
          <View style={styles.safetyGrid}>
            {[
              { icon: 'checkmark-circle-outline' as const, title: 'Verified Providers', desc: 'Every provider submits ID, address proof, and certifications. Manual review by our team.' },
              { icon: 'cash-outline' as const, title: 'Secure Payments', desc: 'Your money is held by Taskifyer until you confirm the job is complete. No upfront risk.' },
              { icon: 'chatbubble-ellipses-outline' as const, title: 'On-Platform Chat', desc: 'All communication stays in the app. We can mediate disputes with full conversation history.' },
              { icon: 'star-outline' as const, title: 'Ratings & Reviews', desc: 'Real reviews from real customers. Providers build reputation; you make informed choices.' },
              { icon: 'warning-outline' as const, title: 'Off-Platform Warning', desc: 'Persistent caution banner reminds you: never pay or chat outside Taskifyer.' },
              { icon: 'call-outline' as const, title: 'Dispute Resolution', desc: 'Open a dispute anytime. Our support team investigates and resolves fairly.' },
            ].map((feature, i) => (
              <View key={i} style={styles.safetyCard}>
                <View style={styles.safetyIcon}>
                  <Ionicons name={feature.icon} size={24} color={Colors.success} />
                </View>
                <Text style={styles.safetyTitle}>{feature.title}</Text>
                <Text style={styles.safetyDesc}>{feature.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* For Providers */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="construct-outline" size={24} color={Colors.orange} />
            <Text style={styles.sectionTitle}>For Service Providers</Text>
          </View>
          <View style={styles.providerCard}>
            <Text style={styles.providerText}>
              Taskifyer helps you grow your business without the hassle of chasing payments or marketing.
            </Text>
            <View style={styles.providerList}>
              {[
                'Create service listings with your prices and availability',
                'Get booked by customers in your area',
                'Chat with customers before the job',
                'Get paid fast after job completion (1-3 business days)',
                'Build your reputation with reviews and ratings',
                'Verified badge increases trust and bookings',
              ].map((item, i) => (
                <View key={i} style={styles.providerItem}>
                  <Ionicons name="chevron-forward" size={16} color={Colors.orange} />
                  <Text style={styles.providerItemText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="stats-chart-outline" size={24} color={Colors.orange} />
            <Text style={styles.sectionTitle}>By the Numbers</Text>
          </View>
          <View style={styles.statsGrid}>
            {[
              { num: '500+', label: 'Verified Providers' },
              { num: '2,000+', label: 'Jobs Completed' },
              { num: '4.8★', label: 'Average Rating' },
              { num: '24h', label: 'Avg. Response Time' },
            ].map((stat, i) => (
              <View key={i} style={styles.statCard}>
                <Text style={styles.statNumber}>{stat.num}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <Text style={styles.ctaTitle}>Ready to Get Started?</Text>
          <Text style={styles.ctaSubtitle}>
            Whether you need a service or want to offer one, Taskifyer makes it simple, safe, and reliable.
          </Text>
          <View style={styles.ctaButtons}>
            <TouchableOpacity
              style={styles.ctaButtonPrimary}
              onPress={() => Linking.openURL('https://taskifyer.com/register')}
            >
              <Text style={styles.ctaButtonText}>Create Free Account</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.ctaButtonSecondary}
              onPress={() => Linking.openURL('https://taskifyer.com/services')}
            >
              <Text style={styles.ctaButtonTextSecondary}>Browse Services</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer Links */}
        <View style={styles.footerLinks}>
          <TouchableOpacity onPress={() => Linking.openURL('https://taskifyer.com/terms')}>
            <Text style={styles.footerLink}>Terms of Service</Text>
          </TouchableOpacity>
          <Text style={styles.footerDivider}>•</Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://taskifyer.com/privacy')}>
            <Text style={styles.footerLink}>Privacy Policy</Text>
          </TouchableOpacity>
          <Text style={styles.footerDivider}>•</Text>
          <TouchableOpacity onPress={() => Linking.openURL('mailto:support@taskifyer.com')}>
            <Text style={styles.footerLink}>Contact Support</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.copyright}>
          © {new Date().getFullYear()} Taskifyer. All rights reserved.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = () =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
    hero: { alignItems: 'center', marginBottom: Spacing.xxxl, paddingTop: Spacing.xl },
    logoContainer: { marginBottom: Spacing.lg },
    heroTitle: { fontSize: 32, fontWeight: '800', color: Colors.text, textAlign: 'center', lineHeight: 40 },
    heroTitleHighlight: { color: Colors.primary },
    heroSubtitle: { fontSize: 16, color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.md, lineHeight: 24, paddingHorizontal: Spacing.lg },
    section: { marginBottom: Spacing.xxxl },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: Spacing.lg },
    sectionTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
    missionCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg },
    missionText: { fontSize: 15, color: Colors.textSecondary, lineHeight: 24 },
    stepsGrid: { gap: Spacing.md },
    stepCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center' },
    stepIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
    stepTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, textAlign: 'center', marginBottom: 4 },
    stepDesc: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
    safetyGrid: { gap: Spacing.md },
    safetyCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, flexDirection: 'row', gap: 12 },
    safetyIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: Colors.successLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    safetyTitle: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 2 },
    safetyDesc: { fontSize: 13, color: Colors.textMuted, lineHeight: 20 },
    providerCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg },
    providerText: { fontSize: 15, color: Colors.textSecondary, lineHeight: 24, marginBottom: Spacing.lg },
    providerList: { gap: Spacing.sm },
    providerItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    providerItemText: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, flex: 1 },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: Spacing.md },
    statCard: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center', flex: 1, minWidth: '45%' },
    statNumber: { fontSize: 28, fontWeight: '800', color: Colors.primary },
    statLabel: { fontSize: 12, color: Colors.textMuted, textAlign: 'center', marginTop: 4 },
    ctaSection: { alignItems: 'center', marginBottom: Spacing.xxxl, paddingHorizontal: Spacing.lg },
    ctaTitle: { fontSize: 24, fontWeight: '800', color: Colors.text, textAlign: 'center', marginBottom: Spacing.sm },
    ctaSubtitle: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
    ctaButtons: { flexDirection: 'row', gap: Spacing.md, flexWrap: 'wrap', justifyContent: 'center' },
    ctaButtonPrimary: { backgroundColor: Colors.primary, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg, borderRadius: Radius.lg },
    ctaButtonSecondary: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg, borderRadius: Radius.lg },
    ctaButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    ctaButtonTextSecondary: { color: Colors.text, fontWeight: '700', fontSize: 16 },
    footerLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
    footerLink: { fontSize: 13, color: Colors.primary, fontWeight: '600' },
    footerDivider: { fontSize: 13, color: Colors.textMuted },
    copyright: { fontSize: 12, color: Colors.textMuted, textAlign: 'center' },
  });