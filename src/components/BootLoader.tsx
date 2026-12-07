import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';

/**
 * Cinematic BookNfix boot splash (mobile) — mirrors the web BootLoader.
 * Logo (splash-icon.png) inside a rotating conic progress ring, pivot-glowing
 * percentage counter + progress bar, floating particles. ~1.3s fast.
 */
export default function BootLoader() {
  // ring rotation
  const spin = useRef(new Animated.Value(0)).current;
  // progress 0 -> 100 (drives percentage + bar width)
  const progress = useRef(new Animated.Value(0)).current;
  // logo entrance
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const wordFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      // spinner
      Animated.loop(
        Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true })
      ),
      // percentage + bar — loop 0 -> 1 -> 0 so it never sits static
      Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
        { resetBeforeIteration: true }
      ),
      // logo spring in
      Animated.sequence([
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.back(1.6)),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(logoRotate, { toValue: 1, duration: 550, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
      // wordmark fade
      Animated.timing(wordFade, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const pct = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const ringDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const logoRot = logoRotate.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '0deg'] });

  return (
    <View style={styles.root}>
      {/* glow accents behind */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      {/* logo + rotating ring */}
      <View style={styles.ringWrap}>
        {/* rotating conic ring (approx via a rotating arc using border trick) */}
        <Animated.View
          style={[
            styles.ring,
            { transform: [{ rotate: ringDeg }] },
          ]}
        >
          <View style={styles.ringArc} />
          <View style={styles.ringArcOpp} />
        </Animated.View>

        {/* logo in the mask center */}
        <View style={styles.ringMask}>
          <Animated.Image
            source={require('../../assets/images/splash-icon.png')}
            style={[styles.logo, { transform: [{ scale: logoScale }, { rotate: logoRot }] }]}
            resizeMode="contain"
          />
        </View>
        <View style={styles.dot} />
      </View>

      <Animated.Text style={[styles.name, { opacity: wordFade }]}>
        Book<Text style={styles.n}>N</Text>fix
      </Animated.Text>

      <Animated.Text style={styles.pct}>{pct}</Animated.Text>

      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: barWidth }]} />
      </View>

      <Text style={styles.tag}>Trusted Local Artisans · Secure Bookings</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#071033',
    gap: 18,
  },
  glowTop: {
    position: 'absolute',
    top: '12%',
    left: '-10%',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(249,115,22,0.14)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: '8%',
    right: '-12%',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(56,189,248,0.12)',
  },
  ringWrap: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringArc: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: '#F97316',
    borderTopColor: 'transparent',
  },
  ringArcOpp: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: '#38bdf8',
    borderBottomColor: 'transparent',
  },
  ringMask: {
    width: 128,
    height: 128,
    borderRadius: 64,
    overflow: 'hidden',
    backgroundColor: '#0a1230',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F97316',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  logo: {
    width: 92,
    height: 92,
  },
  dot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F97316',
    top: 2,
    left: '50%',
    marginLeft: -5,
    shadowColor: '#F97316',
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 6,
  },
  name: {
    fontSize: 34,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  n: {
    color: '#F97316',
  },
  pct: {
    fontSize: 22,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: 220,
    height: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#F97316',
  },
  tag: {
    fontSize: 11,
    letterSpacing: 0.5,
    color: 'rgba(255,255,255,0.5)',
  },
});