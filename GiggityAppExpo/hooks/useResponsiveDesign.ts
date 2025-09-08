import { Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Custom hook for responsive design utilities
 * Provides screen size categories, responsive spacing, and font scaling
 */
export function useResponsiveDesign() {
  const { width: screenWidth, height: screenHeight, fontScale } = Dimensions.get('window');
  const insets = useSafeAreaInsets();

  // Screen size categories
  const isSmallScreen = screenWidth < 375;
  const isMediumScreen = screenWidth >= 375 && screenWidth <= 414;
  const isLargeScreen = screenWidth > 414;
  const isTablet = screenWidth > 768;

  // Responsive spacing
  const spacing = {
    xs: isSmallScreen ? 4 : 6,
    sm: isSmallScreen ? 8 : 12,
    md: isSmallScreen ? 12 : 16,
    lg: isSmallScreen ? 16 : 24,
    xl: isSmallScreen ? 24 : 32,
    xxl: isSmallScreen ? 32 : 48,
  };

  // Responsive font sizes
  const getResponsiveFontSize = (baseSize: number) => {
    let size = baseSize;
    if (isSmallScreen) {
      size = baseSize * 0.9;
    } else if (isLargeScreen) {
      size = baseSize * 1.1;
    } else if (isTablet) {
      size = baseSize * 1.2;
    }
    // Respect user's font scale setting but cap at 130% to prevent overflow
    return Math.min(size * fontScale, baseSize * 1.3);
  };

  // Responsive padding based on screen width percentage
  const getResponsivePadding = (percentage: number = 0.04) => {
    return Math.max(16, screenWidth * percentage);
  };

  // Touch target sizes (minimum 44pt for accessibility)
  const touchTarget = {
    small: Math.max(44, isSmallScreen ? 40 : 44),
    medium: Math.max(48, isSmallScreen ? 44 : 48),
    large: Math.max(56, isSmallScreen ? 48 : 56),
  };

  return {
    screenWidth,
    screenHeight,
    fontScale,
    insets,
    isSmallScreen,
    isMediumScreen,
    isLargeScreen,
    isTablet,
    spacing,
    getResponsiveFontSize,
    getResponsivePadding,
    touchTarget,
  };
}

