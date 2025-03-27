import { StyleSheet, ScrollView, View, Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';

const { width } = Dimensions.get('window');

export default function JournalScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Journal</ThemedText>
      
      {/* First Section */}
      <View style={styles.sectionContainer}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Recent Entries</ThemedText>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.scrollView}
        >
          {[1, 2, 3].map((item) => (
            <ThemedView key={item} style={styles.card}>
              <ThemedText type="defaultSemiBold">Entry {item}</ThemedText>
              <ThemedText>Date: {new Date().toLocaleDateString()}</ThemedText>
            </ThemedView>
          ))}
        </ScrollView>
      </View>

      {/* Second Section */}
      <View style={styles.sectionContainer}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Mood Tracker</ThemedText>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.scrollView}
        >
          {['😊', '😌', '😐', '😔', '😢'].map((mood, index) => (
            <ThemedView key={index} style={styles.moodCard}>
              <ThemedText style={styles.moodEmoji}>{mood}</ThemedText>
              <ThemedText>Mood {index + 1}</ThemedText>
            </ThemedView>
          ))}
        </ScrollView>
      </View>

      {/* Third Section */}
      <View style={styles.sectionContainer}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Categories</ThemedText>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.scrollView}
        >
          {['Personal', 'Work', 'Ideas', 'Goals'].map((category, index) => (
            <ThemedView key={index} style={styles.categoryCard}>
              <ThemedText type="defaultSemiBold">{category}</ThemedText>
            </ThemedView>
          ))}
        </ScrollView>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    marginTop: 20,
    marginBottom: 20,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 18,
  },
  scrollView: {
    flexGrow: 0,
  },
  card: {
    width: width * 0.7,
    height: 120,
    marginRight: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  moodCard: {
    width: 80,
    height: 100,
    marginRight: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  categoryCard: {
    width: 120,
    height: 60,
    marginRight: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
}); 