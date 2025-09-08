import { StyleSheet, View, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Dimensions, Modal, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Camera, CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import faceRecognitionService, { StoredFace as ServiceStoredFace, RecognitionResult } from '@/services/FaceRecognitionService';

const { width: screenWidth } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;

interface StoredFace {
  id: string;
  name: string;
  imageUri: string;
  embedding?: number[];
  dateAdded: string;
}

export default function FaceRecognitionScreen() {
  const insets = useSafeAreaInsets();
  const [storedFaces, setStoredFaces] = useState<StoredFace[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [recognitionResult, setRecognitionResult] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [serverConnected, setServerConnected] = useState(false);
  const [cameraRef, setCameraRef] = useState<CameraView | null>(null);
  const [showNameInput, setShowNameInput] = useState(false);
  const [currentImageUri, setCurrentImageUri] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');

  useEffect(() => {
    requestPermissions();
    initializeApp();
  }, []);

  const initializeApp = async () => {
    await checkServerConnection();
    await loadStoredFaces();
  };

  const checkServerConnection = async () => {
    const isConnected = await faceRecognitionService.testConnection();
    setServerConnected(isConnected);
    if (!isConnected) {
      Alert.alert(
        'Server Connection',
        'Face recognition server is not running. Some features may not work.\n\nTo start the server, run the Python backend on your laptop.',
        [{ text: 'OK' }]
      );
    }
  };

  const requestPermissions = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  const loadStoredFaces = async () => {
    try {
      // Try to load from server first
      if (serverConnected) {
        const result = await faceRecognitionService.getAllFaces();
        if (result.success && result.data) {
          const serverFaces: StoredFace[] = result.data.map(face => ({
            id: face.id,
            name: face.name,
            imageUri: '', // We don't store image URIs on server
            embedding: [],
            dateAdded: face.date_added
          }));
          setStoredFaces(serverFaces);
          return;
        }
      }
      
      // Fallback to local storage
      const stored = await AsyncStorage.getItem('stored_faces');
      if (stored) {
        setStoredFaces(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load stored faces:', error);
    }
  };

  const saveStoredFaces = async (faces: StoredFace[]) => {
    try {
      await AsyncStorage.setItem('stored_faces', JSON.stringify(faces));
      setStoredFaces(faces);
    } catch (error) {
      console.error('Failed to save stored faces:', error);
    }
  };

  const addNewFace = async () => {
    // Show option to choose between camera and gallery
    Alert.alert(
      'Add New Face',
      'How would you like to add a photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: () => addFaceFromCamera() },
        { text: 'Choose from Gallery', onPress: () => addFaceFromGallery() },
      ]
    );
  };

  const addFaceFromCamera = async () => {
    if (!hasPermission) {
      Alert.alert('Permission needed', 'Camera permission is required');
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await processCapturedFace(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const addFaceFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await processCapturedFace(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select photo');
    }
  };

  const processCapturedFace = async (imageUri: string) => {
    setCurrentImageUri(imageUri);
    setNameInput('');
    setShowNameInput(true);
  };

  const saveFaceWithName = async () => {
    if (!nameInput.trim() || !currentImageUri) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }

    setIsLoading(true);
    setShowNameInput(false);
    
    try {
      console.log('Adding face:', nameInput.trim(), 'Server connected:', serverConnected);
      
      if (serverConnected) {
        // Send to Python backend
        console.log('Sending to backend...');
        const result = await faceRecognitionService.addFace(nameInput.trim(), currentImageUri);
        console.log('Backend result:', result);
        
        if (result.success) {
          Alert.alert('Success', `Added ${nameInput} to face database`);
          await loadStoredFaces(); // Reload from server
        } else {
          console.error('Backend error:', result.error);
          Alert.alert('Error', result.error || 'Failed to add face to server');
        }
      } else {
        // Fallback to local storage
        console.log('Server offline, saving locally...');
        const newFace: StoredFace = {
          id: Date.now().toString(),
          name: nameInput.trim(),
          imageUri: currentImageUri,
          dateAdded: new Date().toISOString(),
        };

        const updatedFaces = [...storedFaces, newFace];
        await saveStoredFaces(updatedFaces);
        Alert.alert('Success', `Added ${nameInput} to local database (server offline)`);
      }
    } catch (error: any) {
      console.error('Add face error:', error);
      Alert.alert('Error', `Failed to add face: ${error.message}`);
    }
    
    setIsLoading(false);
    setCurrentImageUri(null);
    setNameInput('');
  };

  const deleteFace = async (id: string, name: string) => {
    Alert.alert(
      'Delete Face',
      `Are you sure you want to remove ${name} from the database?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (serverConnected) {
                const result = await faceRecognitionService.deleteFace(id);
                if (result.success) {
                  Alert.alert('Success', `Removed ${name} from face database`);
                  await loadStoredFaces(); // Reload from server
                } else {
                  throw new Error(result.error || 'Failed to delete face');
                }
              } else {
                const updatedFaces = storedFaces.filter(face => face.id !== id);
                await saveStoredFaces(updatedFaces);
                Alert.alert('Success', `Removed ${name} from local database`);
              }
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete face');
            }
          },
        },
      ]
    );
  };

  const startRecognition = () => {
    if (hasPermission) {
      setShowCamera(true);
      setRecognitionResult(null);
    } else {
      Alert.alert('Permission needed', 'Camera permission is required for face recognition');
    }
  };

  const captureAndRecognize = async () => {
    if (!cameraRef) return;
    
    setIsRecognizing(true);
    setRecognitionResult(null);

    try {
      // Capture image from camera
      const photo = await cameraRef.takePictureAsync({
        quality: 0.8,
        base64: false,
      });

      if (photo && serverConnected) {
        // Send to backend for recognition
        console.log('Captured photo for recognition:', photo.uri);
        console.log('Server connected:', serverConnected);
        
        const result = await faceRecognitionService.recognizeFace(photo.uri);
        console.log('Recognition result:', result);
        
        if (result.success && result.data) {
          const recognition: RecognitionResult = result.data;
          if (recognition.name !== 'Unknown') {
            setRecognitionResult(`Recognized: ${recognition.name} (${Math.round(recognition.confidence * 100)}%)`);
          } else {
            setRecognitionResult('Unknown person');
          }
        } else {
          console.error('Recognition failed:', result.error);
          setRecognitionResult(result.error || 'Recognition failed');
        }
      } else if (!serverConnected) {
        // Fallback: simulate recognition with stored faces
        if (storedFaces.length > 0) {
          const randomFace = storedFaces[Math.floor(Math.random() * storedFaces.length)];
          setRecognitionResult(`Simulated: ${randomFace.name} (server offline)`);
        } else {
          setRecognitionResult('Unknown person (server offline)');
        }
      } else {
        setRecognitionResult('Failed to capture image');
      }
    } catch (error: any) {
      setRecognitionResult(`Error: ${error.message || 'Recognition failed'}`);
    }

    setIsRecognizing(false);
  };

  if (showCamera && hasPermission) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.cameraContainer, { paddingTop: insets.top }]}>
          <View style={styles.cameraHeader}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setShowCamera(false)}
            >
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>
            <ThemedText style={styles.cameraTitle}>Face Recognition</ThemedText>
            <View style={styles.placeholder} />
          </View>

          <CameraView 
            style={styles.camera} 
            facing="front"
            ref={setCameraRef}
          >
            <View style={styles.cameraOverlay}>
              <View style={styles.faceFrame} />
              
              {recognitionResult && (
                <View style={styles.resultContainer}>
                  <ThemedText style={styles.resultText}>
                    {recognitionResult}
                  </ThemedText>
                </View>
              )}
            </View>
          </CameraView>

          <View style={styles.cameraControls}>
            <TouchableOpacity
              style={[styles.captureButton, isRecognizing && styles.captureButtonDisabled]}
              onPress={captureAndRecognize}
              disabled={isRecognizing}
            >
              {isRecognizing ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Ionicons name="scan" size={32} color="#ffffff" />
              )}
            </TouchableOpacity>
            <ThemedText style={styles.captureText}>
              {isRecognizing ? 'Recognizing...' : 'Tap to recognize face'}
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={[styles.headerContainer, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerContent}>
          <View style={styles.titleSection}>
            <ThemedText style={styles.welcomeText}>Face Recognition</ThemedText>
            <ThemedText type="title" style={styles.appTitle}>Manage Faces</ThemedText>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={[styles.statusButton, { backgroundColor: serverConnected ? '#2ecc71' : '#e74c3c' }]}
              onPress={checkServerConnection}
            >
              <Ionicons 
                name={serverConnected ? "checkmark-circle" : "alert-circle"} 
                size={16} 
                color="#ffffff" 
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addButton} onPress={addNewFace}>
              <Ionicons name="add" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView 
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Recognition Button */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.recognizeButton} onPress={startRecognition}>
            <View style={styles.recognizeButtonContent}>
              <Ionicons name="camera" size={32} color="#ffffff" />
              <ThemedText style={styles.recognizeButtonText}>Start Recognition</ThemedText>
              <ThemedText style={styles.recognizeButtonSubtext}>
                Open camera to recognize faces
              </ThemedText>
            </View>
          </TouchableOpacity>
        </View>

        {/* Stored Faces */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>
            Stored Faces ({storedFaces.length})
          </ThemedText>
          
          {storedFaces.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={64} color="#6c757d" />
              <ThemedText style={styles.emptyStateText}>No faces stored</ThemedText>
              <ThemedText style={styles.emptyStateSubtext}>
                Add faces to start recognizing people
              </ThemedText>
            </View>
          ) : (
            <View style={styles.facesGrid}>
              {storedFaces.map((face) => (
                <View key={face.id} style={styles.faceCard}>
                  <View style={styles.faceImageContainer}>
                    <Ionicons name="person" size={40} color="#6c757d" />
                  </View>
                  <ThemedText style={styles.faceName} numberOfLines={1}>
                    {face.name}
                  </ThemedText>
                  <ThemedText style={styles.faceDate}>
                    {new Date(face.dateAdded).toLocaleDateString()}
                  </ThemedText>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => deleteFace(face.id, face.name)}
                  >
                    <Ionicons name="trash-outline" size={16} color="#e74c3c" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Instructions */}
        <View style={styles.section}>
          <View style={styles.instructionsCard}>
            <ThemedText style={styles.instructionsTitle}>How to use:</ThemedText>
            <View style={styles.instructionItem}>
              <Ionicons name="add-circle-outline" size={20} color="#3498db" />
              <ThemedText style={styles.instructionText}>
                Tap + to add a face (camera or gallery)
              </ThemedText>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="camera-outline" size={20} color="#3498db" />
              <ThemedText style={styles.instructionText}>
                Use "Start Recognition" to identify people
              </ThemedText>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="trash-outline" size={20} color="#3498db" />
              <ThemedText style={styles.instructionText}>
                Long press on faces to remove them
              </ThemedText>
            </View>
          </View>
        </View>
      </ScrollView>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#3498db" />
          <ThemedText style={styles.loadingText}>Processing...</ThemedText>
        </View>
      )}

      {/* Name Input Modal */}
      <Modal
        visible={showNameInput}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowNameInput(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ThemedText style={styles.modalTitle}>Add Face</ThemedText>
            <ThemedText style={styles.modalSubtitle}>Enter the person's name:</ThemedText>
            
            <TextInput
              style={styles.nameInput}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Enter name..."
              placeholderTextColor="#6c757d"
              autoFocus={true}
              returnKeyType="done"
              onSubmitEditing={saveFaceWithName}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowNameInput(false);
                  setCurrentImageUri(null);
                  setNameInput('');
                }}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveFaceWithName}
              >
                <ThemedText style={styles.saveButtonText}>Add Face</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  
  // Header
  headerContainer: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Math.max(20, screenWidth * 0.05),
    paddingBottom: 16,
  },
  titleSection: {
    flex: 1,
  },
  welcomeText: {
    fontSize: isSmallScreen ? 14 : 16,
    color: '#6c757d',
    marginBottom: 4,
  },
  appTitle: {
    fontSize: isSmallScreen ? 24 : 28,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#3498db',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Main Content
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Math.max(20, screenWidth * 0.05),
    paddingTop: 20,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: isSmallScreen ? 18 : 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },

  // Recognition Button
  recognizeButton: {
    backgroundColor: '#3498db',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  recognizeButtonContent: {
    alignItems: 'center',
  },
  recognizeButtonText: {
    fontSize: isSmallScreen ? 18 : 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 12,
    marginBottom: 4,
  },
  recognizeButtonSubtext: {
    fontSize: 14,
    color: '#ffffff',
    opacity: 0.9,
    textAlign: 'center',
  },

  // Camera
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  backButton: {
    padding: 8,
  },
  cameraTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceFrame: {
    width: 200,
    height: 200,
    borderWidth: 2,
    borderColor: '#3498db',
    borderRadius: 100,
    borderStyle: 'dashed',
  },
  resultContainer: {
    position: 'absolute',
    top: 100,
    backgroundColor: 'rgba(52, 152, 219, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  resultText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  cameraControls: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  captureButtonDisabled: {
    backgroundColor: '#6c757d',
  },
  captureText: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
  },

  // Faces Grid
  facesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
  },
  faceCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    width: (screenWidth - 64) / 2,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
    position: 'relative',
  },
  faceImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  faceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
    textAlign: 'center',
  },
  faceDate: {
    fontSize: 12,
    color: '#6c757d',
  },
  deleteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
  },

  // Empty State
  emptyState: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6c757d',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
  },

  // Instructions
  instructionsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#6c757d',
    marginLeft: 12,
    flex: 1,
  },

  // Loading
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#ffffff',
    marginTop: 16,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 20,
  },
  nameInput: {
    borderWidth: 2,
    borderColor: '#3498db',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#2c3e50',
    marginBottom: 24,
    backgroundColor: '#f8f9fa',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#e9ecef',
  },
  saveButton: {
    backgroundColor: '#3498db',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});
