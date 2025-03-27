import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { ThemedText } from './ThemedText';
import { Ionicons } from '@expo/vector-icons';
import { resetMemoryToProfile } from '../data/memoryLoader';

type MemoryProfileSelectorProps = {
  onProfileSelected: () => void;
};

export const MemoryProfileSelector = ({ onProfileSelected }: MemoryProfileSelectorProps) => {
  const handleSelectProfile = async (profile: 'default' | 'john' | 'sarah') => {
    await resetMemoryToProfile(profile);
    onProfileSelected();
  };

  return (
    <View style={styles.container}>
      <ThemedText style={styles.title}>Select Memory Profile</ThemedText>
      
      <Pressable 
        style={styles.profileButton}
        onPress={() => handleSelectProfile('default')}
      >
        <Ionicons name="person-outline" size={20} color="#fff" />
        <ThemedText style={styles.profileText}>Demo User (Technology, AI)</ThemedText>
      </Pressable>
      
      <Pressable 
        style={styles.profileButton}
        onPress={() => handleSelectProfile('john')}
      >
        <Ionicons name="person-outline" size={20} color="#fff" />
        <ThemedText style={styles.profileText}>John Smith (Hiking, Photography)</ThemedText>
      </Pressable>
      
      <Pressable 
        style={styles.profileButton}
        onPress={() => handleSelectProfile('sarah')}
      >
        <Ionicons name="person-outline" size={20} color="#fff" />
        <ThemedText style={styles.profileText}>Sarah Johnson (Yoga, Travel)</ThemedText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#222',
    borderRadius: 12,
    width: '90%',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#fff',
    textAlign: 'center',
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  profileText: {
    color: '#fff',
    marginLeft: 12,
    fontSize: 16,
  },
}); 