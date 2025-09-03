// constants/theme.ts

// Bold and fun bottle green theme inspired by original design
export const ThemeColors = {
  // Primary - Vibrant Mint/Seafoam Green (like original)
  primary: {
    main: '#7DD3C0', // Vibrant mint green (more bold)
    light: '#A8E6D7', // Lighter mint
    dark: '#5BB5A2', // Deeper mint
    glass: 'rgba(125, 211, 192, 0.20)', // Glass effect with mint
    glassMedium: 'rgba(125, 211, 192, 0.35)', // Medium transparency
    glassStrong: 'rgba(125, 211, 192, 0.50)', // Stronger transparency
  },
  
  // Accent Colors - More vibrant to match original
  accent: {
    magenta: '#E085D1', // Brighter magenta/pink (like original arrows)
    olive: '#A8D46F', // Much brighter lime green
    charcoal: '#5A6B73', // Softer charcoal
  },
  
  // Neutral colors
  neutral: {
    white: '#FFFFFF',
    lightGray: '#F0F7F5', // Slight green tint
    mediumGray: '#E3F2EE', // Green-tinted medium gray
    darkGray: '#4A5A52', // Green-tinted dark gray
    black: '#212529',
  },
  
  // Status colors - more vibrant
  status: {
    success: '#7DD3C0', // Use the main mint color
    warning: '#F7D794',
    error: '#FF7675',
    info: '#74B9FF',
  }
};

export const Shadows = {
  glass: {
    shadowColor: ThemeColors.primary.main,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  soft: {
    shadowColor: ThemeColors.neutral.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: ThemeColors.neutral.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  }
};

export const BorderRadius = {
  small: 8,
  medium: 12,
  large: 16,
  xlarge: 20,
  round: 50,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Typography = {
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  fontWeight: {
    light: '300' as const,
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};