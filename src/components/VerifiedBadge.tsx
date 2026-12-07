import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Gold "Verified" tick shown next to provider names everywhere
 * users browse/book services. Rendered only when the provider's
 * KYC verification has been approved by an admin.
 */
export default function VerifiedBadge({ size = 'small' }: { size?: 'small' | 'large' }) {
  const large = size === 'large';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(255, 193, 7, 0.15)',
        borderWidth: 1,
        borderColor: '#FFC107',
        borderRadius: 999,
        paddingHorizontal: large ? 8 : 6,
        paddingVertical: large ? 3 : 2,
        alignSelf: 'flex-start',
      }}
    >
      <Ionicons name="shield-checkmark" size={large ? 14 : 11} color="#FFC107" />
      <Text
        style={{
          color: '#FFC107',
          fontSize: large ? 11 : 9,
          fontWeight: '700',
          letterSpacing: 0.3,
        }}
      >
        VERIFIED
      </Text>
    </View>
  );
}