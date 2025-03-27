import { MemoryContext } from '../app/(tabs)/chatbot';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import memory files
import defaultMemory from './default_memory.json';
import johnMemory from './john_memory.json';
import sarahMemory from './sarah_memory.json';

// Available memory profiles
export const availableMemories = {
  default: defaultMemory as MemoryContext,
  john: johnMemory as MemoryContext,
  sarah: sarahMemory as MemoryContext,
};

// Load memory from file
export const loadMemoryProfile = async (profile: 'default' | 'john' | 'sarah'): Promise<MemoryContext> => {
  try {
    // Get selected memory
    const selectedMemory = availableMemories[profile];
    
    // Save to AsyncStorage
    await AsyncStorage.setItem('memory_context', JSON.stringify(selectedMemory));
    
    // Return the memory
    return selectedMemory;
  } catch (error) {
    console.error('Failed to load memory profile:', error);
    // Return default empty memory
    return { lastUpdated: Date.now() };
  }
};

// Helper function to reset to a specific memory profile
export const resetMemoryToProfile = async (profile: 'default' | 'john' | 'sarah'): Promise<void> => {
  try {
    const memory = availableMemories[profile];
    await AsyncStorage.setItem('memory_context', JSON.stringify(memory));
    console.log(`Memory reset to ${profile} profile`);
  } catch (error) {
    console.error('Failed to reset memory:', error);
  }
}; 