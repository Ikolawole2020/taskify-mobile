import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet, ColorValue } from 'react-native';
import { useAuth } from '../../lib/auth';
import { useNotifications } from '../../lib/notifications';
import { Colors } from '../../constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<string, { icon: IconName; iconActive: IconName }> = {
  home: { icon: 'compass-outline', iconActive: 'compass' },
  bookings: { icon: 'calendar-outline', iconActive: 'calendar' },
  inbox: { icon: 'notifications-outline', iconActive: 'notifications' },
  profile: { icon: 'person-outline', iconActive: 'person' },
  dashboard: { icon: 'grid-outline', iconActive: 'grid' },
  services: { icon: 'construct-outline', iconActive: 'construct' },
};

function TabIcon({
  name,
  focused,
  color,
  size,
}: {
  name: string;
  focused: boolean;
  color: ColorValue;
  size: number;
}) {
  const set = ICONS[name];
  const styles = getStyles();
  return (
    <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
      <Ionicons name={focused ? set.iconActive : set.icon} size={size} color={color as string} />
    </View>
  );
}

export default function TabLayout() {
  const styles = getStyles();
  const { user, loading } = useAuth();
  const { unreadCount } = useNotifications();

  if (loading) return null;

  const isProvider = user?.role === 'PROVIDER';
  const barStyle = {
    ...styles.tabBar,
    ...(isProvider ? styles.providerBar : styles.customerBar),
  };

  // Every screen is declared as a literal <Tabs.Screen> (so Expo Router's
  // static extractor always sees it). Role-appropriate tabs are hidden with
  // `href: null` instead of being conditionally rendered, which keeps the
  // route tree stable and avoids the file-based tab fallback.
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: barStyle,
        tabBarItemStyle: styles.tabItem,
        tabBarLabelStyle: styles.tabLabel,
        tabBarLabelPosition: 'below-icon',
        headerShown: false,
        sceneStyle: { backgroundColor: Colors.background },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Explore',
          tabBarIcon: (p) => <TabIcon name="home" {...p} />,
          ...(isProvider ? { href: null } : {}),
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: (p) => <TabIcon name="dashboard" {...p} />,
          ...(isProvider ? {} : { href: null }),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{ title: 'Bookings', tabBarIcon: (p) => <TabIcon name="bookings" {...p} /> }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Services',
          tabBarIcon: (p) => <TabIcon name="services" {...p} />,
          ...(isProvider ? {} : { href: null }),
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: 'Inbox',
          tabBarIcon: (p) => <TabIcon name="inbox" {...p} />,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: (p) => <TabIcon name="profile" {...p} /> }}
      />
    </Tabs>
  );
}

const getStyles = () =>
  StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    height: 64,
    borderRadius: 24,
    borderTopWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
    paddingTop: 8,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  customerBar: {
    backgroundColor: '#0d1527',
    borderColor: 'rgba(96, 165, 250, 0.25)',
    borderWidth: 1,
  },
  providerBar: {
    backgroundColor: '#0a1120',
    borderColor: 'rgba(249, 115, 22, 0.25)',
    borderWidth: 1,
  },
  tabItem: {
    borderRadius: 14,
    marginHorizontal: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  iconWrap: {
    width: 34,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
  },
  badge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
    backgroundColor: Colors.rose,
  },
});
