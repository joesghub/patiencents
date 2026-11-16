// theme.ts — the Patiencents brand palette (from the Week-2 pitch deck) and the
// React Native Paper theme built from it. One source of truth for colors, so
// screens and the Paper theme never drift apart.
import { MD3DarkTheme } from 'react-native-paper';

// The brand colors. (Approximated from the pitch deck — tweak the hexes here and
// the whole app follows.)
export const colors = {
  green: '#16392B', // deep forest — the app background
  greenCard: '#22503D', // a lighter green — card surfaces (distinct from bg)
  gold: '#F2B33D', // golden yellow — primary accent (buttons, key numbers)
  cream: '#F5EFE0', // off-white — primary text
  mint: '#8FCFA6', // sage green — secondary accent / sub-text
  creamDim: '#B9C9BD', // muted cream-green — captions on the green background
  inkMuted: '#5E7268', // muted green — captions on cream cards
};

// Paper theme: dark base (so default text/icons are light) recolored to brand.
export const patiencentsTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colors.gold, // filled buttons, focus rings, spinners
    onPrimary: colors.green, // text sitting ON a gold button (dark, readable)
    secondary: colors.mint,
    secondaryContainer: colors.gold, // selected segmented-button background
    onSecondaryContainer: colors.green, // its text/check
    background: colors.green,
    surface: colors.greenCard, // Card / sheet surfaces
    onSurface: colors.cream, // text on those surfaces
    outline: colors.mint, // outlined-button borders, dividers
  },
};
