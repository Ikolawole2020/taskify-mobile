// ---- Light / Dark theme ----------------------------------------------------
// Colors is a live proxy: property access always resolves against the ACTIVE
// palette, so toggling the mode updates every component that reads Colors
// during render. Persisted via AsyncStorage through ThemeProvider (lib/theme-context).

type Palette = Record<string, string>;

const darkPalette: Palette = {
  // Deep blue-navy identity
  background: '#071033',
  surface: 'rgba(13, 28, 68, 0.85)',
  surfaceDark: 'rgba(4, 12, 36, 0.9)',
  border: 'rgba(96, 140, 255, 0.16)',
  borderLight: 'rgba(96, 140, 255, 0.07)',
  primary: '#F97316',
  primaryDark: '#ea580c',
  blue: '#3b82f6',
  blueLight: '#93c5fd',
  cyan: '#38bdf8',
  emerald: '#34d399',
  amber: '#fbbf24',
  rose: '#f43f5e',
  text: '#ffffff',
  textSecondary: '#a5b8e8',
  textMuted: '#6479b3',
  textLight: '#c7d5f5',
  slate800: '#16264f',
  slate900: '#0e1b40',
  slate950: '#071033',
};

const lightPalette: Palette = {
  // Warm white + orange identity
  background: '#fdf8f3',
  surface: '#ffffff',
  surfaceDark: '#f9efe6',
  border: 'rgba(234, 88, 12, 0.16)',
  borderLight: 'rgba(234, 88, 12, 0.08)',
  primary: '#ea580c',
  primaryDark: '#c2410c',
  // Interactive accents go orange in light mode
  blue: '#ea580c',
  blueLight: '#c2410c',
  cyan: '#b45309',
  // Semantic status colours stay recognisable
  emerald: '#047857',
  amber: '#b45309',
  rose: '#be123c',
  text: '#1a120b',
  textSecondary: '#6b5545',
  textMuted: '#a08b7a',
  textLight: '#52422f',
  slate800: '#f3e5d8',
  slate900: '#fbf3ec',
  slate950: '#fdf8f3',
};

export type ThemeMode = 'dark' | 'light';

let activeMode: ThemeMode = 'dark';

export function getThemeMode(): ThemeMode {
  return activeMode;
}

export function setThemeMode(mode: ThemeMode) {
  activeMode = mode === 'light' ? 'light' : 'dark';
}

export function toggleThemeMode(): ThemeMode {
  activeMode = activeMode === 'dark' ? 'light' : 'dark';
  return activeMode;
}

const palettes: Record<ThemeMode, Palette> = { dark: darkPalette, light: lightPalette };

// Live Colors object — reads resolve dynamically against the active palette.
export const Colors: Record<string, string> = new Proxy(
  {} as Record<string, string>,
  {
    get(_target, prop: string) {
      return palettes[activeMode][prop] ?? darkPalette[prop] ?? prop;
    },
  }
);

// Backward-compatible exports for existing template components
export const ThemeColors = Colors;

export const Spacing = {
  xs: 2,
  sm: 4,
  md: 8,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const BottomTabInset = 16;

export const MaxContentWidth = 1024;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};

export const Fonts = {
  regular: 'System',
  medium: 'System',
  semiBold: 'System',
  bold: 'System',
  black: 'System',
};

export type ThemeColor = keyof typeof Colors;

export function useThemeColor() {
  return Colors;
}

// Extended category icons with more services
export const categoryIcons: Record<string, string> = {
  electrician: '⚡',
  plumber: '🔧',
  cleaner: '🧹',
  'house cleaner': '🧹',
  barber: '✂️',
  carpenter: '🪚',
  painter: '🎨',
  ac: '❄️',
  'ac repair': '❄️',
  generator: '⚙️',
  mechanic: '🔩',
  tailor: '🧵',
  chef: '👨‍🍳',
  driver: '🚗',
  default: '🛠️',
};

export const getCategoryIcon = (name = '') => {
  const key = name.toLowerCase();
  for (const [k, icon] of Object.entries(categoryIcons)) {
    if (key.includes(k)) return icon;
  }
  return categoryIcons.default;
};

export const getInitials = (name = '') =>
  name
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const formatPrice = (price: number | string) =>
  `₦${Number(price || 0).toLocaleString()}`;

export const formatDate = (dateStr: string) => {
  if (!dateStr) return 'Date TBD';
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

export const formatDateTime = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

// NEW: Location utilities for provider tracking
export const formatCoordinates = (lat: number, lng: number) =>
  `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

export const getDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) => {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(a));
  return Math.round(c * R * 10) / 10; // rounded to 1 decimal place
};

// NEW: Status badge colors
export const statusColors = {
  PENDING: '#f59e0b', // amber-600
  ACCEPTED: '#3b82f6', // blue-500
  IN_PROGRESS: '#06b6d4', // cyan-500
  COMPLETED: '#10b981', // emerald-500
  CANCELLED: '#ef4444', // rose-500
  AWAITING_CONFIRMATION: '#8b5cf6', // violet-500
};

// NEW: Chat status helpers
export const chatStatus = {
  UNLOCKED: 'unlocked', // Payment confirmed
  LOCKED: 'locked', // Job completed
  PENDING: 'pending', // Awaiting payment
};

// NEW: Payment status labels
export const paymentStatusLabels = {
  PENDING: 'Payment Pending',
  CONFIRMED: 'Payment Confirmed',
  PAID: 'Paid (Escrow Held)',
  RELEASED: 'Released to Provider',
};

// NEW: Action button styles by type
export const actionButtonStyles = {
  accept: {
    background: 'rgba(34, 197, 94, 0.15)',
    borderColor: '#22c55e',
    color: '#22c55e',
  },
  complete: {
    background: 'rgba(59, 130, 246, 0.15)',
    borderColor: '#3b82f6',
    color: '#3b82f6',
  },
  confirm: {
    background: 'rgba(59, 130, 246, 0.15)',
    borderColor: '#3b82f6',
    color: '#3b82f6',
  },
  cancel: {
    background: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#ef4444',
    color: '#ef4444',
  },
  dispute: {
    background: 'rgba(254, 202, 87, 0.15)',
    borderColor: '#f59e0b',
    color: '#f59e0b',
  },
};

// NEW: Notification styles
export const notificationStyles = {
  success: {
    background: 'rgba(34, 197, 94, 0.1)',
    borderColor: '#22c55e',
    icon: 'check-circle-outline',
  },
  info: {
    background: 'rgba(59, 130, 246, 0.1)',
    borderColor: '#3b82f6',
    icon: 'information-outline',
  },
  warning: {
    background: 'rgba(254, 202, 87, 0.1)',
    borderColor: '#f59e0b',
    icon: 'alert-triangle-outline',
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#ef4444',
    icon: 'alert-circle-outline',
  },
};

// NEW: Enhanced empty state
export const EmptyStateIcon = {
  services: 'search-outline',
  bookings: 'calendar-outline',
  provider: 'briefcase-outline',
  chat: 'chatbubble-ellipses-outline',
};

// NEW: Progress step styles
export const StepStatus = {
  PENDING: { color: '#6b7280', icon: 'minus-circle' }, // gray-500
  IN_PROGRESS: { color: '#f59e0b', icon: 'hourglass' }, // amber-500
  COMPLETED: { color: '#10b981', icon: 'check-circle' }, // emerald-500
  FAILED: { color: '#ef4444', icon: 'close-circle' }, // rose-500
};

// NEW: Form input enhancements
export const InputVariants = {
  standard: {
    borderColor: 'rgba(96, 140, 255, 0.3)',
    background: 'rgba(96, 140, 255, 0.03)',
  },
  primary: {
    borderColor: '#3b82f6',
    background: 'rgba(59, 130, 246, 0.05)',
  },
  success: {
    borderColor: '#22c55e',
    background: 'rgba(34, 197, 94, 0.05)',
  },
};

// NEW: Toast/p notification presets
export const Toast = {
  success: {
    background: 'rgba(34, 197, 94, 0.9)',
    color: '#ffffff',
    icon: 'check-circle-outline',
  },
  error: {
    background: 'rgba(239, 68, 68, 0.9)',
    color: '#ffffff',
    icon: 'alert-circle-outline',
  },
  info: {
    background: 'rgba(59, 130, 246, 0.9)',
    color: '#ffffff',
    icon: 'information-outline',
  },
};

// NEW: Bottom navigation item styles
export const NavItem = {
  inactiveColor: 'rgba(255, 255, 255, 0.5)',
  activeColor: '#ffffff',
  inactiveBackground: 'transparent',
  activeBackground: 'rgba(255, 255, 255, 0.1)',
};

// NEW: Floating action button styles
export const Fab = {
  backgroundColor: '#F97316',
  borderRadius: 50,
  width: 56,
  height: 56,
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#F97316',
  shadowOpacity: 0.3,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
};

// NEW: Search input enhanced
export const SearchInput = {
  height: 48,
  paddingHorizontal: 16,
  backgroundColor: 'rgba(255, 255, 255, 0.7)',
  borderRadius: 12,
  fontSize: 14,
};

// NEW: Card container with elevation
export const CardElevation = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};

export function useThemeColor() {
  return Colors;
}

// Extended category icons with more services
export const categoryIcons: Record<string, string> = {
  electrician: '⚡',
  plumber: '🔧',
  cleaner: '🧹',
  'house cleaner': '🧹',
  barber: '✂️',
  carpenter: '🪚',
  painter: '🎨',
  ac: '❄️',
  'ac repair': '❄️',
  generator: '⚙️',
  mechanic: '🔩',
  tailor: '🧵',
  chef: '👨‍🍳',
  driver: '🚗',
  default: '🛠️',
};

export const getCategoryIcon = (name = '') => {
  const key = name.toLowerCase();
  for (const [k, icon] of Object.entries(categoryIcons)) {
    if (key.includes(k)) return icon;
  }
  return categoryIcons.default;
};

export const getInitials = (name = '') =>
  name
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const formatPrice = (price: number | string) =>
  `₦${Number(price || 0).toLocaleString()}`;

export const formatDate = (dateStr: string) => {
  if (!dateStr) return 'Date TBD';
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

export const formatDateTime = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

// NEW: Location utilities for provider tracking
export const formatCoordinates = (lat: number, lng: number) =>
  `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

export const getDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) => {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(a));
  return Math.round(c * R * 10) / 10; // rounded to 1 decimal place
};

// NEW: Status badge colors
export const statusColors = {
  PENDING: '#f59e0b', // amber-600
  ACCEPTED: '#3b82f6', // blue-500
  IN_PROGRESS: '#06b6d4', // cyan-500
  COMPLETED: '#10b981', // emerald-500
  CANCELLED: '#ef4444', // rose-500
  AWAITING_CONFIRMATION: '#8b5cf6', // violet-500
};

// NEW: Chat status helpers
export const chatStatus = {
  UNLOCKED: 'unlocked', // Payment confirmed
  LOCKED: 'locked', // Job completed
  PENDING: 'pending', // Awaiting payment
};

// NEW: Payment status labels
export const paymentStatusLabels = {
  PENDING: 'Payment Pending',
  CONFIRMED: 'Payment Confirmed',
  PAID: 'Paid (Escrow Held)',
  RELEASED: 'Released to Provider',
};

// NEW: Action button styles by type
export const actionButtonStyles = {
  accept: {
    background: 'rgba(34, 197, 94, 0.15)',
    borderColor: '#22c55e',
    color: '#22c55e',
  },
  complete: {
    background: 'rgba(59, 130, 246, 0.15)',
    borderColor: '#3b82f6',
    color: '#3b82f6',
  },
  confirm: {
    background: 'rgba(59, 130, 246, 0.15)',
    borderColor: '#3b82f6',
    color: '#3b82f6',
  },
  cancel: {
    background: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#ef4444',
    color: '#ef4444',
  },
  dispute: {
    background: 'rgba(254, 202, 87, 0.15)',
    borderColor: '#f59e0b',
    color: '#f59e0b',
  },
};

// NEW: Notification styles
export const notificationStyles = {
  success: {
    background: 'rgba(34, 197, 94, 0.1)',
    borderColor: '#22c55e',
    icon: 'check-circle-outline',
  },
  info: {
    background: 'rgba(59, 130, 246, 0.1)',
    borderColor: '#3b82f6',
    icon: 'information-outline',
  },
  warning: {
    background: 'rgba(254, 202, 87, 0.1)',
    borderColor: '#f59e0b',
    icon: 'alert-triangle-outline',
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#ef4444',
    icon: 'alert-circle-outline',
  },
};

// NEW: Bottom navigation item styles
export const NavItem = {
  inactiveColor: 'rgba(255, 255, 255, 0.5)',
  activeColor: '#ffffff',
  inactiveBackground: 'transparent',
  activeBackground: 'rgba(255, 255, 255, 0.1)',
};

// NEW: Floating action button styles
export const Fab = {
  backgroundColor: '#F97316',
  borderRadius: 50,
  width: 56,
  height: 56,
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#F97316',
  shadowOpacity: 0.3,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
};

// NEW: Search input enhanced
export const SearchInput = {
  height: 48,
  paddingHorizontal: 16,
  backgroundColor: 'rgba(255, 255, 255, 0.7)',
  borderRadius: 12,
  fontSize: 14,
};

// NEW: Card container with elevation
export const CardElevation = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};