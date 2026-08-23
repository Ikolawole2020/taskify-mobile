import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';

export default function LandingScreen() {
  const styles = getStyles();
  const router = useRouter();
  const { user, loading } = useAuth();

  // Animation values for smooth entrance
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // If already logged in, go straight to the role-appropriate home tab
    if (!loading && user) {
      router.replace(user.role === 'PROVIDER' ? '/(tabs)/dashboard' : '/(tabs)/home');
      return;
    }

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [loading, user]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#F97316" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Background Glow Accents */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Top Badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>✨ Nigeria's Trusted Artisan Marketplace</Text>
        </View>

        {/* Brand Header */}
        <View style={styles.headerContainer}>
          <View style={styles.logoBadge}>
            <Ionicons name="hammer" size={32} color="#F97316" />
          </View>
          <Text style={styles.logoText}>
            Book<Text style={styles.orange}>N</Text>fix
          </Text>
          <Text style={styles.title}>Expert Pros, Right At Your Doorstep</Text>
          <Text style={styles.subtitle}>
            Book verified electricians, plumbers, cleaners, and mechanics instantly with transparent pricing and secure live booking.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={() => router.push('/register')}
          >
            <Text style={styles.primaryButtonText}>Get Started / Register</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.85}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.secondaryButtonText}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>

        {/* Trust Footer */}
        <View style={styles.trustFooter}>
          <View style={styles.trustItem}>
            <Ionicons name="checkmark-circle" size={13} color="#34d399" />
            <Text style={styles.trustText}>Verified Backgrounds</Text>
          </View>
          <View style={styles.trustItem}>
            <Ionicons name="shield-checkmark" size={13} color="#60a5fa" />
            <Text style={styles.trustText}>Secure Bookings</Text>
          </View>
          <View style={styles.trustItem}>
            <Ionicons name="star" size={13} color="#fbbf24" />
            <Text style={styles.trustText}>4.9/5 Rating</Text>
          </View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const getStyles = () =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  glowTop: {
    position: 'absolute',
    top: '15%',
    left: '50%',
    transform: [{ translateX: -200 }],
    width: 400,
    height: 400,
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    borderRadius: 200,
  } as any,
  glowBottom: {
    position: 'absolute',
    bottom: '10%',
    right: '10%',
    width: 300,
    height: 300,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 150,
  } as any,
  content: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 24,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  badge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
    borderColor: 'rgba(249, 115, 22, 0.25)',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 20,
  },
  badgeText: {
    color: '#fb923c',
    fontSize: 12,
    fontWeight: '600',
  },
  headerContainer: {
    alignItems: 'center',
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoText: {
    fontSize: 44,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
    marginBottom: 14,
  },
  orange: {
    color: '#F97316',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#F97316',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#cbd5e1',
    fontSize: 15,
    fontWeight: '600',
  },
  trustFooter: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 16,
    marginBottom: 10,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trustText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
});