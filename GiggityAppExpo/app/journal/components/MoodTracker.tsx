import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

export function MoodTracker() {
  return (
    <View style={styles.sectionContainer}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>Mood Tracker</ThemedText>
      <ThemedView style={styles.moodContainer}>
        {['😊', '😌', '😐', '😔', '😢'].map((mood, index) => (
          <ThemedView key={index} style={styles.moodCard}>
            <ThemedText style={styles.moodEmoji}>{mood}</ThemedText>
            <ThemedText>Mood {index + 1}</ThemedText>
          </ThemedView>
        ))}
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
  moodContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  moodCard: {
    width: '18%',
    height: 80,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
}); 