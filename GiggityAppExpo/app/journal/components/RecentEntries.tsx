import { StyleSheet, View, Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

const { width } = Dimensions.get('window');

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
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 18,
  },
  card: {
    width: width - 32, // Full width minus padding
    height: 120,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
}); 