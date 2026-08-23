// ---- Light / Dark theme ----------------------------------------------------
// Colors is a live proxy: property access always resolves against the ACTIVE
// palette, so toggling the mode updates every component that reads Colors
// during render. Persisted via AsyncStorage through ThemeProvider (lib/theme-context).

type Palette = Record<string, string>;

const darkPalette: Palette = {
  background: '#070b14',
  surface: 'rgba(15, 23, 42, 0.8)',
  surfaceDark: 'rgba(2, 6, 23, 0.8)',
  border: 'rgba(255, 255, 255, 0.1)',
  borderLight: 'rgba(255, 255, 255, 0.05)',
  primary: '#F97316',
  primaryDark: '#ea580c',
  blue: '#2563eb',
  blueLight: '#60a5fa',
  cyan: '#38bdf8',
  emerald: '#34d399',
  amber: '#fbbf24',
  rose: '#f43f5e',
  text: '#ffffff',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  textLight: '#cbd5e1',
  slate800: '#1e293b',
  slate900: '#0f172a',
  slate950: '#020617',
};

const lightPalette: Palette = {
  // Soft cool-grey canvas instead of stark white
  background: '#eef1f7',
  // Solid white cards read cleaner than translucent ones on light
  surface: '#ffffff',
  surfaceDark: '#e6ebf3',
  border: 'rgba(13, 27, 62, 0.08)',
  borderLight: 'rgba(13, 27, 62, 0.04)',
  primary: '#ea580c',
  primaryDark: '#c2410c',
  blue: '#2563eb',
  blueLight: '#1d4ed8',
  cyan: '#0369a1',
  emerald: '#047857',
  amber: '#b45309',
  rose: '#be123c',
  text: '#101828',
  textSecondary: '#475467',
  textMuted: '#98a2b3',
  textLight: '#344054',
  slate800: '#dde3ee',
  slate900: '#f2f5fa',
  slate950: '#eef1f7',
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
export const Colors: Record<string, string> = new Proxy({} as Record<string, string>, {
  get(_target, prop: string) {
    return palettes[activeMode][prop] ?? darkPalette[prop] ?? prop;
  },
});

// Backward-compatible exports for existing template components
export const ThemeColors = Colors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const BottomTabInset = 12;

export const MaxContentWidth = 1000;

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