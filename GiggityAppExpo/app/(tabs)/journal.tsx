import { StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { RecentEntries } from '../journal/components/RecentEntries';

const { width: screenWidth } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={[styles.title, { marginTop: insets.top + 8 }]}>Journal</ThemedText>
      <RecentEntries />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Math.max(16, screenWidth * 0.04),
    paddingTop: 16,
  },
  title: {
    marginBottom: isSmallScreen ? 16 : 20,
    fontSize: isSmallScreen ? 24 : 32,
  },
}); 