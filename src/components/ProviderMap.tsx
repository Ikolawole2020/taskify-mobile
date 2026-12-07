import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Colors } from '../constants/theme';

interface Props {
  latitude?: number | null;
  longitude?: number | null;
  title?: string;
  height?: number;
}

// Full map view. Uses react-native-maps when available.
// Falls back to coordinates + Google Maps link if the library is not installed yet.
export default function ProviderMap({ latitude, longitude, title = 'Provider', height = 200 }: Props) {
  const styles = getStyles();

  if (latitude == null || longitude == null) {
    return (
      <View style={[styles.fallback, { height }]}>
        <Text style={styles.fallbackText}>Location not available yet</Text>
      </View>
    );
  }

  let MapView: any = null;
  let Marker: any = null;
  try {
    const maps = require('react-native-maps');
    MapView = maps.default;
    Marker = maps.Marker;
  } catch {
    // library not installed
  }

  if (MapView && Marker) {
    return (
      <MapView
        style={[styles.map, { height }]}
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
      >
        <Marker coordinate={{ latitude, longitude }} title={title} />
      </MapView>
    );
  }

  // Fallback
  const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
  return (
    <View style={[styles.fallback, { height }]}>
      <Text style={styles.fallbackText}>
        {latitude.toFixed(5)}, {longitude.toFixed(5)}
      </Text>
      <TouchableOpacity onPress={() => Linking.openURL(url)}>
        <Text style={styles.link}>Open in Google Maps</Text>
      </TouchableOpacity>
    </View>
  );
}

const getStyles = () =>
  StyleSheet.create({
    map: {
      borderRadius: 12,
      overflow: 'hidden',
    },
    fallback: {
      backgroundColor: Colors.card,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    },
    fallbackText: {
      color: Colors.textSecondary,
      fontSize: 14,
    },
    link: {
      color: Colors.primary,
      marginTop: 8,
      fontWeight: '600',
    },
  });
