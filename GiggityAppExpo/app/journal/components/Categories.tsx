import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

export function Categories() {
  return (
    <View style={styles.sectionContainer}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>Categories</ThemedText>
      <View style={styles.categoriesContainer}>
        {['Personal', 'Work', 'Ideas', 'Goals'].map((category, index) => (
          <ThemedView key={index} style={styles.categoryCard}>
            <ThemedText type="defaultSemiBold">{category}</ThemedText>
          </ThemedView>
        ))}
      </View>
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
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: '47%',
    height: 60,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
}); 