#!/usr/bin/env python3
"""
Face Recognition Server using ArcFace, RetinaFace, and FAISS
Provides REST API for face registration, deletion, and recognition
"""

import os
import json
import base64
import uuid
from datetime import datetime
from typing import List, Dict, Optional
import logging

import cv2
import numpy as np
from PIL import Image
import faiss
from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from face_processor import FaceProcessor

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Face Recognition API",
    description="Face recognition service using ArcFace, RetinaFace, and FAISS",
    version="1.0.0"
)

# Add CORS middleware for React Native app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize face processor
face_processor = FaceProcessor()

# Data storage paths
DATA_DIR = "face_data"
FACES_DB_PATH = os.path.join(DATA_DIR, "faces.json")
EMBEDDINGS_PATH = os.path.join(DATA_DIR, "embeddings.index")
IMAGES_DIR = os.path.join(DATA_DIR, "images")

# Ensure directories exist
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(IMAGES_DIR, exist_ok=True)

class FaceDatabase:
    def __init__(self):
        self.faces_data = {}
        self.embeddings_index = None
        self.embedding_to_id = {}
        self.load_database()

    def load_database(self):
        """Load existing face database"""
        try:
            if os.path.exists(FACES_DB_PATH):
                with open(FACES_DB_PATH, 'r') as f:
                    self.faces_data = json.load(f)
                logger.info(f"Loaded {len(self.faces_data)} faces from database")
            
            if os.path.exists(EMBEDDINGS_PATH) and self.faces_data:
                self.embeddings_index = faiss.read_index(EMBEDDINGS_PATH)
                # Rebuild embedding to ID mapping
                for i, face_id in enumerate(self.faces_data.keys()):
                    self.embedding_to_id[i] = face_id
                logger.info(f"Loaded FAISS index with {self.embeddings_index.ntotal} embeddings")
            else:
                # Initialize empty FAISS index (512-dimensional for ArcFace)
                self.embeddings_index = faiss.IndexFlatIP(512)
                logger.info("Initialized empty FAISS index")
                
        except Exception as e:
            logger.error(f"Error loading database: {e}")
            self.faces_data = {}
            self.embeddings_index = faiss.IndexFlatIP(512)
            self.embedding_to_id = {}

    def save_database(self):
        """Save face database to files"""
        try:
            with open(FACES_DB_PATH, 'w') as f:
                json.dump(self.faces_data, f, indent=2)
            
            faiss.write_index(self.embeddings_index, EMBEDDINGS_PATH)
            logger.info("Database saved successfully")
        except Exception as e:
            logger.error(f"Error saving database: {e}")

    def add_face(self, name: str, image_data: bytes) -> Dict:
        """Add a new face to the database"""
        try:
            # Generate unique ID
            face_id = str(uuid.uuid4())
            
            # Process image and extract embedding
            embedding = face_processor.extract_embedding(image_data)
            if embedding is None:
                raise HTTPException(status_code=400, detail="No face detected in image")
            
            # Save image
            image_filename = f"{face_id}.jpg"
            image_path = os.path.join(IMAGES_DIR, image_filename)
            with open(image_path, 'wb') as f:
                f.write(image_data)
            
            # Add to database
            self.faces_data[face_id] = {
                "name": name,
                "image_path": image_path,
                "date_added": datetime.now().isoformat(),
                "embedding_index": self.embeddings_index.ntotal
            }
            
            # Add embedding to FAISS index
            embedding_normalized = embedding / np.linalg.norm(embedding)
            self.embeddings_index.add(embedding_normalized.reshape(1, -1))
            self.embedding_to_id[self.embeddings_index.ntotal - 1] = face_id
            
            # Save database
            self.save_database()
            
            logger.info(f"Added face: {name} (ID: {face_id})")
            return {
                "id": face_id,
                "name": name,
                "message": "Face added successfully"
            }
            
        except Exception as e:
            logger.error(f"Error adding face: {e}")
            raise HTTPException(status_code=500, detail=str(e))

    def delete_face(self, face_id: str) -> Dict:
        """Delete a face from the database"""
        try:
            if face_id not in self.faces_data:
                raise HTTPException(status_code=404, detail="Face not found")
            
            face_data = self.faces_data[face_id]
            name = face_data["name"]
            
            # Remove image file
            if os.path.exists(face_data["image_path"]):
                os.remove(face_data["image_path"])
            
            # Remove from database
            del self.faces_data[face_id]
            
            # Rebuild FAISS index (expensive but necessary for proper deletion)
            self._rebuild_faiss_index()
            
            # Save database
            self.save_database()
            
            logger.info(f"Deleted face: {name} (ID: {face_id})")
            return {"message": f"Face '{name}' deleted successfully"}
            
        except Exception as e:
            logger.error(f"Error deleting face: {e}")
            raise HTTPException(status_code=500, detail=str(e))

    def _rebuild_faiss_index(self):
        """Rebuild FAISS index after deletion"""
        try:
            self.embeddings_index = faiss.IndexFlatIP(512)
            self.embedding_to_id = {}
            
            for i, (face_id, face_data) in enumerate(self.faces_data.items()):
                # Re-extract embedding from saved image
                with open(face_data["image_path"], 'rb') as f:
                    image_data = f.read()
                
                embedding = face_processor.extract_embedding(image_data)
                if embedding is not None:
                    embedding_normalized = embedding / np.linalg.norm(embedding)
                    self.embeddings_index.add(embedding_normalized.reshape(1, -1))
                    self.embedding_to_id[i] = face_id
                    face_data["embedding_index"] = i
                    
            logger.info("FAISS index rebuilt successfully")
        except Exception as e:
            logger.error(f"Error rebuilding FAISS index: {e}")

    def recognize_face(self, image_data: bytes, threshold: float = 0.6) -> Optional[Dict]:
        """Recognize a face in the given image"""
        try:
            if self.embeddings_index.ntotal == 0:
                return {"name": "Unknown", "confidence": 0.0, "message": "No faces in database"}
            
            # Extract embedding from query image
            embedding = face_processor.extract_embedding(image_data)
            if embedding is None:
                return {"name": "Unknown", "confidence": 0.0, "message": "No face detected"}
            
            # Normalize embedding
            embedding_normalized = embedding / np.linalg.norm(embedding)
            
            # Search in FAISS index - get top 3 matches for better analysis
            similarities, indices = self.embeddings_index.search(
                embedding_normalized.reshape(1, -1), k=min(3, self.embeddings_index.ntotal)
            )
            
            # Log all similarity scores for debugging
            logger.info(f"Face similarity scores: {similarities[0]}")
            logger.info(f"Face indices: {indices[0]}")
            
            if len(similarities[0]) > 0:
                # Get the best match
                best_similarity = similarities[0][0]
                best_index = indices[0][0]
                
                logger.info(f"Best match: similarity={best_similarity:.3f}, threshold={threshold}")
                
                if best_similarity > threshold and best_index in self.embedding_to_id:
                    face_id = self.embedding_to_id[best_index]
                    name = self.faces_data[face_id]["name"]
                    
                    # Check if there's a significant gap between best and second-best match
                    confidence_gap = 0.0
                    if len(similarities[0]) > 1:
                        second_best = similarities[0][1]
                        confidence_gap = best_similarity - second_best
                        logger.info(f"Confidence gap: {confidence_gap:.3f}")
                    
                    logger.info(f"✅ Recognized: {name} (similarity: {best_similarity:.3f}, gap: {confidence_gap:.3f})")
                    return {
                        "name": name,
                        "confidence": float(best_similarity),
                        "face_id": face_id,
                        "message": f"Recognized {name}"
                    }
                else:
                    logger.info(f"❌ No confident match: best_similarity={best_similarity:.3f} < threshold={threshold}")
            
            return {"name": "Unknown", "confidence": 0.0, "message": "No match found"}
            
        except Exception as e:
            logger.error(f"Error recognizing face: {e}")
            return {"name": "Unknown", "confidence": 0.0, "message": f"Recognition error: {str(e)}"}

    def get_all_faces(self) -> List[Dict]:
        """Get all stored faces"""
        faces = []
        for face_id, face_data in self.faces_data.items():
            faces.append({
                "id": face_id,
                "name": face_data["name"],
                "date_added": face_data["date_added"]
            })
        return faces

# Initialize database
db = FaceDatabase()

@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Face Recognition API", "status": "running"}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "faces_count": len(db.faces_data),
        "embeddings_count": db.embeddings_index.ntotal if db.embeddings_index else 0
    }

@app.post("/faces/add")
async def add_face(name: str = Form(...), image: UploadFile = File(...)):
    """Add a new face to the database"""
    try:
        logger.info(f"Received add_face request: name='{name}', image.filename='{image.filename}', content_type='{image.content_type}'")
        
        if not image.content_type or not image.content_type.startswith('image/'):
            logger.error(f"Invalid content type: {image.content_type}")
            raise HTTPException(status_code=400, detail="File must be an image")
        
        image_data = await image.read()
        logger.info(f"Image data size: {len(image_data)} bytes")
        
        result = db.add_face(name, image_data)
        logger.info(f"Successfully added face: {result}")
        return JSONResponse(content=result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in add_face endpoint: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/faces/{face_id}")
async def delete_face(face_id: str):
    """Delete a face from the database"""
    result = db.delete_face(face_id)
    return JSONResponse(content=result)

@app.post("/faces/recognize")
async def recognize_face(image: UploadFile = File(...)):
    """Recognize a face in the uploaded image"""
    try:
        logger.info(f"Received recognize request: image.filename='{image.filename}', content_type='{image.content_type}'")
        
        if not image.content_type or not image.content_type.startswith('image/'):
            logger.error(f"Invalid content type for recognition: {image.content_type}")
            raise HTTPException(status_code=400, detail="File must be an image")
        
        image_data = await image.read()
        logger.info(f"Recognition image data size: {len(image_data)} bytes")
        
        result = db.recognize_face(image_data)
        logger.info(f"Recognition result: {result}")
        return JSONResponse(content=result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in recognize_face endpoint: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/faces")
async def get_faces():
    """Get all stored faces"""
    faces = db.get_all_faces()
    return JSONResponse(content={"faces": faces, "count": len(faces)})

@app.post("/faces/recognize_base64")
async def recognize_face_base64(data: dict):
    """Recognize a face from base64 encoded image"""
    try:
        if "image" not in data:
            raise HTTPException(status_code=400, detail="Missing 'image' field")
        
        # Decode base64 image
        image_data = base64.b64decode(data["image"])
        result = db.recognize_face(image_data)
        return JSONResponse(content=result)
        
    except Exception as e:
        logger.error(f"Error in recognize_face_base64 endpoint: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    logger.info("Starting Face Recognition Server...")
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
