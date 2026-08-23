import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { getMediaUrl } from '../lib/api';
import { Colors } from '../constants/theme';

type RemoteImageProps = {
  uri?: string | null;
  style?: any;
  contentFit?: 'cover' | 'contain';
  /** Shown while loading and if the image fails (e.g. initials or an emoji) */
  fallback?: React.ReactNode;
  /** Background shown behind the fallback / while the image loads */
  placeholderColor?: string;
};

/**
 * Image loader that resolves API-relative media paths and degrades
 * gracefully to a fallback (initials, emoji, skeleton) when there is
 * no image or the request fails — so the UI never shows a broken image.
 */
export default function RemoteImage({
  uri,
  style,
  contentFit = 'cover',
  fallback = null,
  placeholderColor,
}: RemoteImageProps) {
  const [errored, setErrored] = useState(false);
  const styles = getStyles();

  if (!uri || errored) {
    return (
      <View
        style={[
          styles.fallback,
          style,
          placeholderColor ? { backgroundColor: placeholderColor } : null,
        ]}
      >
        {fallback}
      </View>
    );
  }

  return (
    <Image
      source={{ uri: getMediaUrl(uri) }}
      style={style}
      contentFit={contentFit}
      cachePolicy="memory-disk"
      transition={150}
      onError={() => setErrored(true)}
    />
  );
}

const getStyles = () =>
  StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceDark,
  },
});
