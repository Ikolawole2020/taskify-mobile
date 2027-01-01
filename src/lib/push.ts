// Expo push notification registration + foreground/background handlers.
// Gracefully no-ops if expo-notifications isn't installed yet:
//   npx expo install expo-notifications expo-device
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import API from './api';

let _initialized = false;

export async function registerForPushNotifications() {
  try {
    // Optional dependency — skip silently if not installed
    let Notifications: any = null;
    let Device: any = null;
    try {
      Notifications = require('expo-notifications');
      Device = require('expo-device');
    } catch {
      return; // expo-notifications not installed yet
    }

    if (!Device.isDevice || Platform.OS === 'web') {
      // Push only works on physical devices
      return;
    }

    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;
    if (status !== 'granted') {
      const request = await Notifications.requestPermissionsAsync();
      status = request.status;
    }
    if (status !== 'granted') return;

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData?.data;
    if (!token) return;

    // Register with our backend (idempotent)
    await API.post('devices/', { token, platform: Platform.OS });
  } catch {
    // Never break the app over push registration
  }
}

/**
 * Initialize notification listeners and foreground presentation.
 * Safe to call multiple times; only runs once.
 */
export async function setupNotificationListeners() {
  if (_initialized) return;
  _initialized = true;

  let Notifications: any = null;
  try {
    Notifications = require('expo-notifications');
  } catch {
    return; // expo-notifications not installed
  }

  // 1) Foreground presentation: show banner + sound even when app is open
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // 2) Notification received while app is foregrounded
  Notifications.addNotificationReceivedListener((notification: any) => {
    console.log('Push received (foreground):', notification.request.content.data);
    // Optionally: update in-app badge, refresh inbox, etc.
  });

  // 3) User tapped a notification (app was backgrounded or killed)
  Notifications.addNotificationResponseReceivedListener((response: any) => {
    const data = response.notification.request.content.data || {};
    console.log('Push tapped:', data);

    // Deep-link based on payload
    const { type, bookingId, roomId, serviceId } = data;
    try {
      if (type === 'booking' && bookingId) {
        router.push(`/booking-detail?bookingId=${bookingId}` as any);
      } else if (type === 'chat' && roomId) {
        router.push(`/chat?roomId=${roomId}` as any);
      } else if (type === 'service' && serviceId) {
        router.push(`/service-detail?id=${serviceId}` as any);
      } else if (type === 'inbox') {
        router.push('/inbox' as any);
      }
    } catch (e) {
      console.warn('Push deep-link failed:', e);
    }
  });

  // 4) If app was launched from a killed state by a notification
  const launchNotif = await Notifications.getLastNotificationResponseAsync();
  if (launchNotif) {
    const data = launchNotif.notification.request.content.data || {};
    const { type, bookingId, roomId, serviceId } = data;
    try {
      if (type === 'booking' && bookingId) {
        router.push(`/booking-detail?bookingId=${bookingId}` as any);
      } else if (type === 'chat' && roomId) {
        router.push(`/chat?roomId=${roomId}` as any);
      } else if (type === 'service' && serviceId) {
        router.push(`/service-detail?id=${serviceId}` as any);
      } else if (type === 'inbox') {
        router.push('/inbox' as any);
      }
    } catch (e) {
      console.warn('Launch push deep-link failed:', e);
    }
  }

  // Android: create a notification channel (required on Android 8+)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6366F1',
      sound: 'default',
    });
    await Notifications.setNotificationChannelAsync('bookings', {
      name: 'Bookings',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#10B981',
      sound: 'default',
    });
    await Notifications.setNotificationChannelAsync('chat', {
      name: 'Chat',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6366F1',
      sound: 'default',
    });
    await Notifications.setNotificationChannelAsync('payments', {
      name: 'Payments',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#F59E0B',
      sound: 'default',
    });
  }
}
