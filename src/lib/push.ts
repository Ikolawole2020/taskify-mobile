// Expo push notification registration.
// Gracefully no-ops if expo-notifications isn't installed yet:
//   npx expo install expo-notifications expo-device
import { Platform } from 'react-native';
import API from './api';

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
