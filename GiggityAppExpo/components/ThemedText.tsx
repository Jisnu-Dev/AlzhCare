import { Text, type TextProps, StyleSheet, Dimensions } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

const { width: screenWidth, fontScale } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;
const isLargeScreen = screenWidth > 414;

// Calculate responsive font sizes based on screen size and font scale
const getResponsiveFontSize = (baseSize: number) => {
  let size = baseSize;
  if (isSmallScreen) {
    size = baseSize * 0.9;
  } else if (isLargeScreen) {
    size = baseSize * 1.1;
  }
  // Respect user's font scale setting
  return Math.min(size * fontScale, baseSize * 1.3); // Cap at 130% to prevent overflow
};

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: getResponsiveFontSize(16),
    lineHeight: getResponsiveFontSize(24),
  },
  defaultSemiBold: {
    fontSize: getResponsiveFontSize(16),
    lineHeight: getResponsiveFontSize(24),
    fontWeight: '600',
  },
  title: {
    fontSize: getResponsiveFontSize(32),
    fontWeight: 'bold',
    lineHeight: getResponsiveFontSize(36),
  },
  subtitle: {
    fontSize: getResponsiveFontSize(20),
    fontWeight: 'bold',
    lineHeight: getResponsiveFontSize(24),
  },
  link: {
    lineHeight: getResponsiveFontSize(30),
    fontSize: getResponsiveFontSize(16),
    color: '#0a7ea4',
  },
});
