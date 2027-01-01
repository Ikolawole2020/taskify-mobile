// ==========================================
// NOVA - Premium Modern Design System v2
// A sophisticated, accessible UI design for the artisanal services marketplace
// Features: Elegant dark & light mode, premium color palette, modern components
// ==========================================

// ---- Light / Dark theme ----------------------------------------------------
// Colors is a live proxy: property access always resolves against the ACTIVE
// palette, so toggling the mode updates every component that reads Colors
// during render. Persisted via AsyncStorage through ThemeProvider (lib/theme-context).

type Palette = Record<string, string>;

const darkPalette: Palette = {
  // Deep midnight with warm gold accents - premium dark mode
  background: '#0b0e17',
  surface: 'rgba(10, 14, 20, 0.9)',
  surfaceDark: 'rgba(7, 10, 15, 0.85)',
  border: 'rgba(100, 100, 180, 0.12)',
  borderLight: 'rgba(100, 100, 180, 0.06)',
  // Primary: Sophisticated indigo-violet
  primary: '#8b5cf6', // violet-500
  primaryDark: '#7c3aed',
  secondary: '#a78bfa', // violet-300
  secondaryDark: '#8b5cf6',
  // Accent: Warm gold for action highlights
  accent: '#f59e0b', // amber-600
  accentDark: '#d97706',
  // Success: Emerald green for confirmations
  success: '#10b981', // emerald-500
  successLight: '#34d399',
  // Error: Rose red for errors
  error: '#ef4444', // rose-500
  errorLight: '#f87171',
  // Warning: Amber for warnings
  warning: '#f59e0b', // amber-600
  warningLight: '#fcd34d',
  // Info: Sky blue for informational
  info: '#3b82f6', // blue-500
  infoLight: '#60a5fa',
  
  // Text colors - carefully calibrated for both modes
  text: '#f8fafc',
  textSecondary: '#a3a8fc',
  textMuted: '#6b7280',
  textLight: '#e2e8f0',
  
  // Surface variations
  neutral: '#1e293b', // slate-900
  neutralDark: '#0f172a', // slate-950
  neutralMuted: '#475569', // slate-600
};

const lightPalette: Palette = {
  // Clean warm neutrals with indigo accent - fresh light mode
  background: '#faf0ff',
  surface: '#ffffff',
  surfaceDark: '#f8f4ff',
  border: 'rgba(100, 100, 180, 0.15)',
  borderLight: 'rgba(100, 100, 180, 0.08)',
  // Primary: Sophisticated indigo-violet (consistent across modes)
  primary: '#8b5cf6', // violet-500
  primaryDark: '#7c3aed',
  secondary: '#a78bfa', // violet-300
  secondaryDark: '#8b5cf6',
  // Accent: Warm gold for action highlights
  accent: '#f59e0b', // amber-600
  accentDark: '#d97706',
  // Success: Emerald green for confirmations
  success: '#10b981', // emerald-500
  successLight: '#34d399',
  // Error: Rose red for errors
  error: '#ef4444', // rose-500
  errorLight: '#f87171',
  // Warning: Amber for warnings
  warning: '#f59e0b', // amber-600
  warningLight: '#fcd34d',
  // Info: Sky blue for informational
  info: '#3b82f6', // blue-500
  infoLight: '#60a5fa',
  
  // Text colors - carefully calibrated for both modes
  text: '#1e293b', // slate-900
  textSecondary: '#64748b',
  textMuted: '#94a3b8',
  textLight: '#64748b',
  
  // Surface variations
  neutral: '#f1f5f9', // slate-100
  neutralDark: '#e2e8f0', // slate-200
  neutralMuted: '#94a3b8', // slate-400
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
// Backward-compatible aliases for older color names used across screens.
const colorAliases: Record<string, string> = {
  emerald: 'success',
  rose: 'error',
  danger: 'error',
  amber: 'warning',
  blue: 'info',
  blueLight: 'infoLight',
  cyan: 'infoLight',
  slate800: 'neutral',
};

export const Colors: Record<string, string> = new Proxy(
  {} as Record<string, string>,
  {
    get(_target, prop: string) {
      const key = colorAliases[prop] ?? prop;
      return palettes[activeMode][key] ?? darkPalette[key] ?? lightPalette[key] ?? prop;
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
  '2xl': 32,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  lg: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  // Premium elevated shadow
  xl: {
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};

export const Fonts = {
  regular: 'System',
  medium: 'System',
  semiBold: 'System Bold',
  bold: 'System Bold',
  black: 'System Black',
};

export type ThemeColor = keyof typeof Colors;

export function useThemeColor() {
  return Colors;
}

// ==========================================
// EXPANDED: Category Icons & Branding
// ==========================================

export const categoryIcons: Record<string, string> = {
  electrician: '⚡',
  plumber: '🔧',
  cleaner: '🧹',
  'house cleaner': '🧹',
  barber: '✂️',
  carpenter: '🪜',
  painter: '🎨',
  ac: '❄️',
  'ac repair': '❄️',
  generator: '⚙️',
  mechanic: '🔧',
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

// ==========================================
// NEW: Location utilities for provider tracking
// ==========================================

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

// ==========================================
// NEW: Status badge colors (enhanced)
// ==========================================

export const statusColors = {
  PENDING: '#f59e0b', // amber-600
  ACCEPTED: '#8b5cf6', // violet-500
  IN_PROGRESS: '#8b5cf6', // violet-500 (updated from teal)
  COMPLETED: '#10b981', // emerald-500
  CANCELLED: '#ef4444', // rose-500
  AWAITING_CONFIRMATION: '#a78bfa', // violet-500
};

// ==========================================
// NEW: Chat status helpers
// ==========================================

export const chatStatus = {
  UNLOCKED: 'unlocked', // Payment confirmed
  LOCKED: 'locked', // Job completed
  PENDING: 'pending', // Awaiting payment
};

// ==========================================
// NEW: Payment status labels
// ==========================================

export const paymentStatusLabels = {
  PENDING: 'Payment Pending',
  CONFIRMED: 'Payment Confirmed',
  PAID: 'Paid (Escrow Held)',
  RELEASED: 'Released to Provider',
};

// ==========================================
// NEW: Action button styles by type
// ==========================================

export const actionButtonStyles = {
  accept: {
    background: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8b5cf6',
    color: '#8b5cf6',
  },
  complete: {
    background: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10b981',
    color: '#10b981',
  },
  confirm: {
    background: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8b5cf6',
    color: '#8b5cf6',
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

// ==========================================
// NEW: Notification styles
// ==========================================

export const notificationStyles = {
  success: {
    background: 'rgba(139, 92, 246, 0.1)',
    borderColor: '#8b5cf6',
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

// ==========================================
// NEW: Enhanced empty state
// ==========================================

export const EmptyStateIcon = {
  services: 'search-outline',
  bookings: 'calendar-outline',
  provider: 'briefcase-outline',
  chat: 'chatbubble-ellipses-outline',
};

// ==========================================
// NEW: Progress step styles
// ==========================================

export const StepStatus = {
  PENDING: { color: '#6b7280', icon: 'minus-circle' }, // gray-500
  IN_PROGRESS: { color: '#8b5cf6', icon: 'hourglass' }, // violet-500
  COMPLETED: { color: '#10b981', icon: 'check-circle' }, // emerald-500
  FAILED: { color: '#ef4444', icon: 'close-circle' }, // rose-500
};

// ==========================================
// NEW: Form input enhancements
// ==========================================

export const InputVariants = {
  standard: {
    borderColor: 'rgba(100, 100, 180, 0.3)',
    background: 'rgba(100, 100, 180, 0.03)',
  },
  primary: {
    borderColor: '#8b5cf6',
    background: 'rgba(139, 92, 246, 0.05)',
  },
  success: {
    borderColor: '#10b981',
    background: 'rgba(15, 157, 107, 0.05)',
  },
};

// ==========================================
// NEW: Toast/p notification presets
// ==========================================

export const Toast = {
  success: {
    background: 'rgba(139, 92, 246, 0.9)',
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
  warning: {
    background: 'rgba(254, 202, 87, 0.9)',
    color: '#1a1a1a',
    icon: 'alert-triangle-outline',
  },
};

// ==========================================
// NEW: Bottom navigation item styles
// ==========================================

export const NavItem = {
  inactiveColor: 'rgba(255, 255, 255, 0.4)',
  activeColor: '#8b5cf6',
  inactiveBackground: 'transparent',
  activeBackground: 'rgba(139, 92, 246, 0.1)',
};

// ==========================================
// NEW: Floating action button styles
// ==========================================

export const Fab = {
  backgroundColor: '#8b5cf6',
  borderRadius: 50,
  width: 56,
  height: 56,
  justifyContent: 'center',
  alignItems: 'center',
  shadowColor: '#8b5cf6',
  shadowOpacity: 0.35,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 8,
};

// ==========================================
// NEW: Search input enhanced
// ==========================================

export const SearchInput = {
  height: 52,
  paddingHorizontal: 16,
  backgroundColor: 'rgba(255, 255, 255, 0.8)',
  borderRadius: 14,
  fontSize: 15,
  borderWidth: 1,
  borderColor: 'rgba(100, 100, 180, 0.3)',
};

// ==========================================
// NEW: Card container with elevation
// ==========================================

export const CardElevation = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  xl: {
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};

// ==========================================
// NEW: Divider style
// ==========================================

export const Divider = {
  height: 1,
  borderColor: 'rgba(100, 100, 180, 0.1)',
  backgroundColor: 'rgba(100, 100, 180, 0.1)',
};

// ==========================================
// NEW: Tab bar item styles
// ==========================================

export const TabBarItem = {
  paddingHorizontal: 12,
  paddingVertical: 8,
  borderRadius: 20,
};

// ==========================================
// NEW: Avatar enhanced
// ==========================================

export const AvatarSize = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
};

// ==========================================
// NEW: Message / chat bubble styles
// ==========================================

export const MessageBubble = {
  sender: {
    background: 'rgba(139, 92, 246, 0.2)',
    color: '#8b5cf6',
  },
  receiver: {
    background: 'rgba(255, 255, 255, 0.8)',
    color: '#1e293b',
  },
  time: {
    fontSize: 10,
    color: 'rgba(100, 100, 180, 0.5)',
  },
};

// ==========================================
// NEW: Loading skeleton styles
// ==========================================

export const Skeleton = {
  bg: 'rgba(255, 255, 255, 0.4)',
  radius: 8,
  height: 16,
};

// ==========================================
// NEW: Section padding helpers
// ==========================================

export const Section = {
  padding: 24,
  paddingHorizontal: 24,
};

export const SectionSm = {
  padding: 16,
  paddingHorizontal: 16,
};

// ==========================================
// NEW: Animated gradient background
// ==========================================

export const Gradient = {
  // Deep gradient for dark mode
  dark: 'linear-gradient(135deg, #0b0e17 0%, #1a202c 100%)',
  // Light gradient for light mode  
  light: 'linear-gradient(135deg, #faf0ff 0%, #e2e8f0 100%)',
};

// Export default for convenience
export default Colors;