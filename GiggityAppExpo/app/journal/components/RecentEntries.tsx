import { StyleSheet, View, Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

const { width: screenWidth } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;
const isLargeScreen = screenWidth > 414;

export function RecentEntries() {
  return (
    <View style={styles.sectionContainer}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>My day</ThemedText>
      <ThemedView style={styles.card}>
        <ThemedText type="defaultSemiBold">Today's Entry</ThemedText>
        <ThemedText>Date: {new Date().toLocaleDateString()}</ThemedText>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: isSmallScreen ? 16 : 24,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: isSmallScreen ? 16 : isLargeScreen ? 20 : 18,
  },
  card: {
    width: screenWidth - (screenWidth * 0.08), // Responsive width with 4% padding on each side
    minHeight: isSmallScreen ? 100 : 120,
    padding: isSmallScreen ? 12 : 16,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
}); 