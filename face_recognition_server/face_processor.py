#!/usr/bin/env python3
"""
Face processing module using RetinaFace for detection and ArcFace for recognition
"""

import cv2
import numpy as np
from PIL import Image
import logging
from typing import Optional, List, Tuple
import io

try:
    import mediapipe as mp
    MEDIAPIPE_AVAILABLE = True
except ImportError:
    MEDIAPIPE_AVAILABLE = False

try:
    import insightface
    INSIGHTFACE_AVAILABLE = True
    RETINAFACE_AVAILABLE = True  # InsightFace includes RetinaFace
except ImportError as e:
    logging.warning(f"Import error: {e}. Falling back to MediaPipe/OpenCV.")
    RETINAFACE_AVAILABLE = False
    INSIGHTFACE_AVAILABLE = False

logger = logging.getLogger(__name__)

class FaceProcessor:
    def __init__(self):
        """Initialize face detection and recognition models"""
        self.detector = None
        self.recognizer = None
        self.mp_face_detection = None
        self.mp_face_mesh = None
        self.initialized = False
        
        self._initialize_models()

    def _initialize_models(self):
        """Initialize face detection and recognition models"""
        try:
            # Initialize face detection and recognition with InsightFace (includes RetinaFace + ArcFace)
            if INSIGHTFACE_AVAILABLE:
                logger.info("Initializing InsightFace with RetinaFace detector and ArcFace embeddings...")
                try:
                    self.recognizer = insightface.app.FaceAnalysis(
                        providers=['CPUExecutionProvider'],  # Use CPU for compatibility
                        allowed_modules=['detection', 'recognition']  # Enable both detection and recognition
                    )
                    self.recognizer.prepare(ctx_id=0, det_size=(640, 640))
                    self.detector = "insightface"
                    logger.info("✅ InsightFace initialized with RetinaFace + ArcFace!")
                except Exception as e:
                    logger.error(f"Error initializing InsightFace: {e}")
                    logger.info("Falling back to MediaPipe...")
                    raise e
            elif MEDIAPIPE_AVAILABLE:
                logger.info("Falling back to MediaPipe face detection...")
                self.mp_face_detection = mp.solutions.face_detection.FaceDetection(
                    model_selection=1, min_detection_confidence=0.7
                )
                self.mp_face_mesh = mp.solutions.face_mesh.FaceMesh(
                    static_image_mode=True,
                    max_num_faces=1,
                    refine_landmarks=True,
                    min_detection_confidence=0.7,
                    min_tracking_confidence=0.5
                )
                self.detector = "mediapipe"
                self.recognizer = None
                logger.warning("Using MediaPipe for detection, fallback method for recognition")
            else:
                logger.info("Falling back to OpenCV Haar cascade detector...")
                self.detector = cv2.CascadeClassifier(
                    cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
                )
                self.recognizer = None
                logger.warning("Using OpenCV for detection, fallback method for recognition")

            self.initialized = True
            logger.info("Face processor initialized successfully")
            
        except Exception as e:
            logger.error(f"Error initializing face processor: {e}")
            self.initialized = False

    def _image_from_bytes(self, image_data: bytes) -> Optional[np.ndarray]:
        """Convert image bytes to OpenCV format"""
        try:
            # Convert bytes to PIL Image
            pil_image = Image.open(io.BytesIO(image_data))
            
            # Convert PIL to OpenCV format
            opencv_image = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
            
            return opencv_image
        except Exception as e:
            logger.error(f"Error converting image: {e}")
            return None

    def detect_faces_retinaface(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect faces using RetinaFace"""
        try:
            faces = RetinaFace.detect_faces(image)
            face_boxes = []
            
            if isinstance(faces, dict):
                for face_key, face_data in faces.items():
                    if 'facial_area' in face_data:
                        x1, y1, x2, y2 = face_data['facial_area']
                        face_boxes.append((x1, y1, x2 - x1, y2 - y1))
            
            return face_boxes
        except Exception as e:
            logger.error(f"RetinaFace detection error: {e}")
            return []

    def detect_faces_mediapipe(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect faces using MediaPipe"""
        try:
            # Convert BGR to RGB for MediaPipe
            rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            h, w, _ = image.shape
            
            # Process the image
            results = self.mp_face_detection.process(rgb_image)
            face_boxes = []
            
            if results.detections:
                for detection in results.detections:
                    bbox = detection.location_data.relative_bounding_box
                    x = int(bbox.xmin * w)
                    y = int(bbox.ymin * h)
                    width = int(bbox.width * w)
                    height = int(bbox.height * h)
                    
                    # Ensure coordinates are within image bounds
                    x = max(0, x)
                    y = max(0, y)
                    width = min(width, w - x)
                    height = min(height, h - y)
                    
                    face_boxes.append((x, y, width, height))
            
            return face_boxes
        except Exception as e:
            logger.error(f"MediaPipe detection error: {e}")
            return []

    def detect_faces_opencv(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect faces using OpenCV Haar cascades"""
        try:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            faces = self.detector.detectMultiScale(
                gray, 
                scaleFactor=1.1, 
                minNeighbors=5, 
                minSize=(30, 30)
            )
            return [(x, y, w, h) for x, y, w, h in faces]
        except Exception as e:
            logger.error(f"OpenCV detection error: {e}")
            return []

    def detect_faces_insightface(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect faces using InsightFace (RetinaFace)"""
        try:
            faces = self.recognizer.get(image)
            face_boxes = []
            
            for face in faces:
                bbox = face.bbox.astype(int)
                x, y, x2, y2 = bbox
                w = x2 - x
                h = y2 - y
                face_boxes.append((x, y, w, h))
            
            return face_boxes
        except Exception as e:
            logger.error(f"InsightFace detection error: {e}")
            return []

    def detect_faces(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """Detect faces in image using available detector"""
        if not self.initialized:
            return []

        if self.detector == "insightface" and INSIGHTFACE_AVAILABLE:
            return self.detect_faces_insightface(image)
        elif self.detector == "mediapipe" and MEDIAPIPE_AVAILABLE:
            return self.detect_faces_mediapipe(image)
        elif self.detector == "retinaface" and RETINAFACE_AVAILABLE:
            return self.detect_faces_retinaface(image)
        else:
            return self.detect_faces_opencv(image)

    def extract_embedding_insightface(self, image: np.ndarray) -> Optional[np.ndarray]:
        """Extract face embedding using InsightFace ArcFace"""
        try:
            faces = self.recognizer.get(image)
            if len(faces) > 0:
                # Return embedding of the largest face
                largest_face = max(faces, key=lambda x: (x.bbox[2] - x.bbox[0]) * (x.bbox[3] - x.bbox[1]))
                return largest_face.embedding
            return None
        except Exception as e:
            logger.error(f"InsightFace embedding error: {e}")
            return None

    def extract_embedding_mediapipe(self, image: np.ndarray) -> Optional[np.ndarray]:
        """Extract face embedding using MediaPipe face landmarks"""
        try:
            # Convert BGR to RGB for MediaPipe
            rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            
            # Get face mesh landmarks
            results = self.mp_face_mesh.process(rgb_image)
            
            if not results.multi_face_landmarks:
                return None
            
            face_landmarks = results.multi_face_landmarks[0]
            h, w, _ = image.shape
            
            # Extract 3D coordinates of key facial landmarks
            key_landmarks = [
                0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,  # Face outline
                33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246,  # Right eye
                362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398,  # Left eye
                13, 82, 81, 80, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324,  # Nose
                308, 415, 310, 311, 312, 13, 82, 81, 80, 78,  # Mouth area
                10, 151, 9, 8, 168, 6, 197, 195, 196, 3, 51, 48, 115, 131, 134, 102, 49, 220, 305, 291, 303, 267, 269, 270, 267, 271, 272  # Additional key points
            ]
            
            # Extract normalized coordinates
            features = []
            for idx in key_landmarks[:85]:  # Use first 85 landmarks to get 255 features (3*85)
                if idx < len(face_landmarks.landmark):
                    landmark = face_landmarks.landmark[idx]
                    features.extend([landmark.x, landmark.y, landmark.z])
            
            # Pad to 255 if needed
            while len(features) < 255:
                features.append(0.0)
            features = features[:255]
            
            # Also extract basic pixel features from detected face region
            faces = self.detect_faces_mediapipe(image)
            if faces:
                x, y, w, h = faces[0]
                face_roi = image[y:y+h, x:x+w]
                gray_face = cv2.cvtColor(face_roi, cv2.COLOR_BGR2GRAY)
                resized_face = cv2.resize(gray_face, (16, 16))
                pixel_features = resized_face.flatten().astype(np.float32) / 255.0
                features.extend(pixel_features[:256])  # Add 256 pixel features
            else:
                features.extend([0.0] * 256)
            
            # Create final 512-dimensional embedding (255 + 256 + 1 for confidence)
            embedding = np.array(features[:511], dtype=np.float32)
            embedding = np.append(embedding, 1.0)  # Add confidence score
            
            # Normalize the final embedding
            norm = np.linalg.norm(embedding)
            if norm > 0:
                embedding = embedding / norm
            
            return embedding
        except Exception as e:
            logger.error(f"MediaPipe embedding error: {e}")
            return None

    def extract_embedding_fallback(self, image: np.ndarray) -> Optional[np.ndarray]:
        """Improved fallback embedding extraction using better features"""
        try:
            # Detect face
            faces = self.detect_faces(image)
            if len(faces) == 0:
                return None
            
            # Use the largest face
            x, y, w, h = max(faces, key=lambda face: face[2] * face[3])
            face_roi = image[y:y+h, x:x+w]
            
            # Convert to grayscale and resize to larger size for better features
            gray_face = cv2.cvtColor(face_roi, cv2.COLOR_BGR2GRAY)
            resized_face = cv2.resize(gray_face, (96, 96))
            
            # Apply histogram equalization for better contrast
            resized_face = cv2.equalizeHist(resized_face)
            
            # Extract multiple types of features
            features = []
            
            # 1. Downsample for basic features (first 256 features)
            basic_face = cv2.resize(resized_face, (16, 16))
            basic_features = basic_face.flatten().astype(np.float32) / 255.0
            features.extend(basic_features)
            
            # 2. Gradient magnitude features (next 256 features)
            grad_x = cv2.Sobel(resized_face, cv2.CV_64F, 1, 0, ksize=3)
            grad_y = cv2.Sobel(resized_face, cv2.CV_64F, 0, 1, ksize=3)
            gradient_mag = np.sqrt(grad_x**2 + grad_y**2)
            grad_face = cv2.resize(gradient_mag, (16, 16))
            grad_features = grad_face.flatten().astype(np.float32)
            if np.max(grad_features) > 0:
                grad_features = grad_features / np.max(grad_features)
            features.extend(grad_features)
            
            # Create final 512-dimensional embedding
            embedding = np.array(features, dtype=np.float32)
            
            # Ensure exactly 512 dimensions
            if len(embedding) < 512:
                padding = np.zeros(512 - len(embedding))
                embedding = np.concatenate([embedding, padding])
            else:
                embedding = embedding[:512]
            
            # Normalize the final embedding
            norm = np.linalg.norm(embedding)
            if norm > 0:
                embedding = embedding / norm
            
            return embedding
        except Exception as e:
            logger.error(f"Fallback embedding error: {e}")
            return None

    def extract_embedding(self, image_data: bytes) -> Optional[np.ndarray]:
        """Extract face embedding from image bytes"""
        if not self.initialized:
            logger.error("Face processor not initialized")
            return None

        # Convert image bytes to OpenCV format
        image = self._image_from_bytes(image_data)
        if image is None:
            return None

        # Try InsightFace first (RetinaFace + ArcFace - best quality)
        if self.detector == "insightface" and self.recognizer and INSIGHTFACE_AVAILABLE:
            embedding = self.extract_embedding_insightface(image)
            if embedding is not None:
                logger.info("✅ Using InsightFace ArcFace embedding")
                return embedding

        # Try MediaPipe (good quality, geometric features)
        if self.detector == "mediapipe" and MEDIAPIPE_AVAILABLE:
            embedding = self.extract_embedding_mediapipe(image)
            if embedding is not None:
                logger.info("Using MediaPipe embedding")
                return embedding

        # Use fallback method (basic)
        logger.warning("Using fallback embedding method")
        return self.extract_embedding_fallback(image)

    def preprocess_image(self, image_data: bytes) -> Optional[bytes]:
        """Preprocess image for better face detection"""
        try:
            image = self._image_from_bytes(image_data)
            if image is None:
                return None

            # Resize if too large
            height, width = image.shape[:2]
            if width > 1024:
                scale = 1024 / width
                new_width = 1024
                new_height = int(height * scale)
                image = cv2.resize(image, (new_width, new_height))

            # Enhance image quality
            image = cv2.convertScaleAbs(image, alpha=1.1, beta=10)
            
            # Convert back to bytes
            _, buffer = cv2.imencode('.jpg', image)
            return buffer.tobytes()
            
        except Exception as e:
            logger.error(f"Image preprocessing error: {e}")
            return image_data  # Return original if preprocessing fails

    def get_face_info(self, image_data: bytes) -> dict:
        """Get information about faces in the image"""
        try:
            image = self._image_from_bytes(image_data)
            if image is None:
                return {"faces_detected": 0, "error": "Could not process image"}

            faces = self.detect_faces(image)
            return {
                "faces_detected": len(faces),
                "face_boxes": faces,
                "image_size": image.shape[:2]
            }
        except Exception as e:
            logger.error(f"Face info error: {e}")
            return {"faces_detected": 0, "error": str(e)}
