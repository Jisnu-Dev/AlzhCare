/**
 * Face Recognition Service
 * Handles communication with the Python backend for face recognition
 */

export interface StoredFace {
  id: string;
  name: string;
  imageUri?: string;
  date_added: string;
}

export interface RecognitionResult {
  name: string;
  confidence: number;
  face_id?: string;
  message: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

class FaceRecognitionService {
  private baseUrl: string;
  private timeout: number;

  constructor() {
    // Use laptop's IP address for React Native to connect to the backend
    // Change this IP if your laptop's IP changes
    this.baseUrl = 'http://10.102.97.1:8000';
    this.timeout = 30000; // 30 seconds
  }

  /**
   * Set the server URL (useful for connecting to laptop server)
   */
  setServerUrl(url: string) {
    this.baseUrl = url.replace(/\/$/, ''); // Remove trailing slash
  }

  /**
   * Check if the face recognition server is running
   */
  async checkServerHealth(): Promise<ApiResponse> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        return { success: false, error: `Server error: ${response.status}` };
      }
    } catch (error: any) {
      return { 
        success: false, 
        error: error.name === 'AbortError' ? 'Server timeout' : error.message 
      };
    }
  }

  /**
   * Add a new face to the database
   */
  async addFace(name: string, imageUri: string): Promise<ApiResponse<{ id: string; name: string }>> {
    try {
      const formData = new FormData();
      formData.append('name', name);
      
      // Convert image URI to proper file format for React Native
      const uriParts = imageUri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      
      formData.append('image', {
        uri: imageUri,
        name: `face.${fileType}`,
        type: `image/${fileType}`,
      } as any);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const apiResponse = await fetch(`${this.baseUrl}/faces/add`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (apiResponse.ok) {
        const data = await apiResponse.json();
        return { success: true, data };
      } else {
        console.error('API Response Status:', apiResponse.status);
        console.error('API Response StatusText:', apiResponse.statusText);
        try {
          const errorData = await apiResponse.json();
          console.error('API Error Data:', errorData);
          return { success: false, error: errorData.detail || 'Failed to add face' };
        } catch (e) {
          const errorText = await apiResponse.text();
          console.error('API Error Text:', errorText);
          return { success: false, error: `Server error: ${apiResponse.status}` };
        }
      }
    } catch (error: any) {
      return { 
        success: false, 
        error: error.name === 'AbortError' ? 'Request timeout' : error.message 
      };
    }
  }

  /**
   * Delete a face from the database
   */
  async deleteFace(faceId: string): Promise<ApiResponse> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/faces/${faceId}`, {
        method: 'DELETE',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        const errorData = await response.json();
        return { success: false, error: errorData.detail || 'Failed to delete face' };
      }
    } catch (error: any) {
      return { 
        success: false, 
        error: error.name === 'AbortError' ? 'Request timeout' : error.message 
      };
    }
  }

  /**
   * Get all stored faces
   */
  async getAllFaces(): Promise<ApiResponse<StoredFace[]>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/faces`, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return { success: true, data: data.faces || [] };
      } else {
        return { success: false, error: `Server error: ${response.status}` };
      }
    } catch (error: any) {
      return { 
        success: false, 
        error: error.name === 'AbortError' ? 'Request timeout' : error.message 
      };
    }
  }

  /**
   * Recognize a face in an image
   */
  async recognizeFace(imageUri: string): Promise<ApiResponse<RecognitionResult>> {
    try {
      const formData = new FormData();
      
      // Convert image URI to proper file format for React Native
      const uriParts = imageUri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      
      formData.append('image', {
        uri: imageUri,
        name: `capture.${fileType}`,
        type: `image/${fileType}`,
      } as any);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const apiResponse = await fetch(`${this.baseUrl}/faces/recognize`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (apiResponse.ok) {
        const data = await apiResponse.json();
        return { success: true, data };
      } else {
        console.error('Recognition API Response Status:', apiResponse.status);
        console.error('Recognition API Response StatusText:', apiResponse.statusText);
        try {
          const errorData = await apiResponse.json();
          console.error('Recognition API Error Data:', errorData);
          return { success: false, error: errorData.detail || 'Recognition failed' };
        } catch (e) {
          const errorText = await apiResponse.text();
          console.error('Recognition API Error Text:', errorText);
          return { success: false, error: `Server error: ${apiResponse.status}` };
        }
      }
    } catch (error: any) {
      return { 
        success: false, 
        error: error.name === 'AbortError' ? 'Request timeout' : error.message 
      };
    }
  }

  /**
   * Recognize a face from base64 encoded image
   */
  async recognizeFaceBase64(base64Image: string): Promise<ApiResponse<RecognitionResult>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/faces/recognize_base64`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image: base64Image }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        const errorData = await response.json();
        return { success: false, error: errorData.detail || 'Recognition failed' };
      }
    } catch (error: any) {
      return { 
        success: false, 
        error: error.name === 'AbortError' ? 'Request timeout' : error.message 
      };
    }
  }

  /**
   * Test the connection to the server
   */
  async testConnection(): Promise<boolean> {
    const result = await this.checkServerHealth();
    return result.success;
  }
}

// Export singleton instance
export const faceRecognitionService = new FaceRecognitionService();
export default faceRecognitionService;
