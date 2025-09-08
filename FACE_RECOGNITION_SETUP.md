# Face Recognition Setup Guide

## Overview
This guide will help you set up the Face Recognition feature in the AlzhCare app. The system uses:
- **RetinaFace** for face detection
- **ArcFace** for face embeddings
- **FAISS** for fast similarity search
- **Python FastAPI backend** running on your laptop
- **React Native frontend** for the mobile interface

## Prerequisites

### On Your Laptop
- Python 3.8+ installed
- At least 4GB RAM
- Webcam or camera (optional, for testing)
- Windows/macOS/Linux

### On Your Phone
- AlzhCare app installed
- Camera permission granted
- Connected to the same network as your laptop

## Quick Start

### 1. Setup Python Backend

1. **Navigate to the face recognition server directory:**
   ```bash
   cd face_recognition_server
   ```

2. **Run the setup script:**
   
   **Windows:**
   ```bash
   double-click start_server.bat
   ```
   
   **macOS/Linux:**
   ```bash
   chmod +x start_server.sh
   ./start_server.sh
   ```

3. **Manual setup (if scripts don't work):**
   ```bash
   # Create virtual environment
   python -m venv venv
   
   # Activate virtual environment
   # Windows:
   venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   
   # Install requirements
   pip install -r requirements.txt
   
   # Start server
   python main.py
   ```

### 2. Configure Network Connection

1. **Find your laptop's IP address:**
   
   **Windows:**
   ```cmd
   ipconfig
   ```
   Look for "IPv4 Address" (usually 192.168.x.x)
   
   **macOS/Linux:**
   ```bash
   ifconfig | grep inet
   ```

2. **Update the React Native service:**
   
   Edit `GiggityAppExpo/services/FaceRecognitionService.ts`:
   ```typescript
   constructor() {
     // Replace localhost with your laptop's IP
     this.baseUrl = 'http://192.168.1.100:8000'; // Use your actual IP
     this.timeout = 30000;
   }
   ```

### 3. Test the Setup

1. **Start the Python server** (you should see output like):
   ```
   INFO:     Started server process
   INFO:     Waiting for application startup.
   INFO:     Application startup complete.
   INFO:     Uvicorn running on http://0.0.0.0:8000
   ```

2. **Open the Face Recognition tab** in the mobile app

3. **Check the connection status** - you should see a green checkmark next to the + button

## Usage Guide

### Adding Faces

1. **Tap the + button** in the Face Recognition tab
2. **Select a photo** from your gallery
3. **Enter the person's name**
4. **Wait for processing** - the face will be added to the database

### Recognizing Faces

1. **Tap "Start Recognition"**
2. **Position face** within the blue circle
3. **Tap the scan button** or wait for auto-recognition
4. **View results** - known faces will show name and confidence

### Managing Faces

- **View all stored faces** in the main interface
- **Delete faces** by tapping the trash icon
- **Check server status** with the status indicator

## Advanced Configuration

### Server Settings

Edit `face_recognition_server/main.py` for advanced settings:

```python
# Recognition threshold (0.0-1.0, higher = more strict)
threshold = 0.6

# Server port
port = 8000

# CORS settings (for production)
allow_origins = ["*"]  # Change to specific domains
```

### Model Configuration

The system automatically chooses the best available models:

1. **Primary**: RetinaFace + ArcFace (InsightFace)
2. **Fallback**: OpenCV Haar Cascades + Simple embeddings

### Performance Tuning

For better performance:

1. **Use CPU with multiple cores:**
   ```python
   # In face_processor.py
   self.recognizer.prepare(ctx_id=0, det_size=(640, 640))
   ```

2. **Adjust image size:**
   ```python
   # Smaller images = faster processing
   det_size=(320, 320)  # Default: (640, 640)
   ```

## Troubleshooting

### Common Issues

#### Server Won't Start

**Error: `ModuleNotFoundError`**
```bash
# Reinstall requirements
pip install -r requirements.txt
```

**Error: `Port already in use`**
```bash
# Kill existing process or change port
# Windows:
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux:
lsof -ti:8000 | xargs kill -9
```

#### App Can't Connect

**Red status indicator:**
1. Check if server is running
2. Verify IP address in FaceRecognitionService.ts
3. Ensure both devices are on same network
4. Check firewall settings

**Timeout errors:**
1. Increase timeout in FaceRecognitionService.ts
2. Check network stability
3. Restart server

#### Recognition Issues

**No faces detected:**
1. Ensure good lighting
2. Face should be clearly visible
3. Try different angles
4. Check camera permissions

**Poor recognition accuracy:**
1. Add more photos of the same person
2. Use high-quality, well-lit photos
3. Adjust recognition threshold
4. Retrain with different angles

### Performance Issues

**Slow recognition:**
1. Reduce image quality in camera settings
2. Use smaller detection size
3. Close other applications
4. Check laptop performance

**High memory usage:**
1. Restart server periodically
2. Limit number of stored faces
3. Use CPU-only mode
4. Reduce batch size

## API Documentation

### Endpoints

The server provides a REST API:

- `GET /health` - Check server status
- `POST /faces/add` - Add new face
- `DELETE /faces/{face_id}` - Delete face
- `GET /faces` - List all faces
- `POST /faces/recognize` - Recognize face in image
- `POST /faces/recognize_base64` - Recognize from base64

### API Documentation

Visit `http://your-laptop-ip:8000/docs` for interactive API documentation.

## Security Notes

### Production Deployment

For production use:

1. **Change CORS settings:**
   ```python
   allow_origins = ["https://yourdomain.com"]
   ```

2. **Add authentication:**
   ```python
   # Add API key authentication
   # Add JWT tokens
   ```

3. **Use HTTPS:**
   ```python
   # Configure SSL certificates
   uvicorn.run("main:app", host="0.0.0.0", port=8000, ssl_keyfile="key.pem", ssl_certfile="cert.pem")
   ```

4. **Encrypt stored data:**
   ```python
   # Encrypt face embeddings
   # Encrypt stored images
   ```

### Privacy Considerations

- Face embeddings are mathematical representations, not actual images
- Delete feature removes all associated data
- Local storage option available for offline use
- No data is sent to external services

## Support

### Logs

Check server logs for debugging:
```bash
# Server logs show in console
# Add file logging if needed
```

### Reset Database

To start fresh:
```bash
# Delete all stored data
rm -rf face_data/
# Restart server
python main.py
```

### Model Updates

To update face recognition models:
```bash
# Update InsightFace
pip install --upgrade insightface

# Update RetinaFace
pip install --upgrade retinaface
```

## FAQ

**Q: Can I run this on a cloud server?**
A: Yes, but ensure proper security measures and consider privacy implications.

**Q: How many faces can I store?**
A: Thousands, limited by available storage and memory.

**Q: Does this work offline?**
A: The app has fallback modes, but recognition requires the server.

**Q: Can I use this commercially?**
A: Check the licenses of the underlying models (InsightFace, RetinaFace).

**Q: How accurate is the recognition?**
A: Depends on image quality, lighting, and the number of reference photos.

---

For technical support or feature requests, please check the project documentation or create an issue in the repository.

