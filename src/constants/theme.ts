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