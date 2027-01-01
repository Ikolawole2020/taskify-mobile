import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../lib/auth';
import { NotificationProvider } from '../lib/notifications';
import { ThemeProvider, useTheme } from '../lib/theme-context';
import { Colors } from '../constants/theme';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

function AppShell() {
  // Remount the tree when the theme changes so every screen picks up new colors
  const { mode } = useTheme();
  return (
    <AuthProvider key={mode}>
      <NotificationProvider>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="register" />
          <Stack.Screen name="verify" />
          <Stack.Screen name="login" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="reset-password" />
          <Stack.Screen name="service-detail" />
          <Stack.Screen name="provider-profile" />
          <Stack.Screen name="chat" />
          <Stack.Screen name="provider-services" />
          <Stack.Screen name="service-create" />
          <Stack.Screen name="booking-detail" />
          <Stack.Screen name="verify-provider" />
          <Stack.Screen name="payout-setup" />
          <Stack.Screen name="provider-location" />
          <Stack.Screen name="customer-location" />
          <Stack.Screen name="admin" />
          <Stack.Screen name="terms" />
          <Stack.Screen name="help" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </NotificationProvider>
    </AuthProvider>
  );
}