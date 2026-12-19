
from pathlib import Path

import cv2
import numpy as np
import tensorflow as tf
import webbrowser
import threading
import uvicorn

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "crack_detection_cnn_model.keras"
FRONTEND_PATH = BASE_DIR / "index.html"
UPLOAD_DIR = BASE_DIR / "uploads"

UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(title="Surface Crack Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

model = tf.keras.models.load_model(MODEL_PATH)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/")
def home():
    return FileResponse(FRONTEND_PATH)


@app.get("/style.css")
def get_stylesheet():
    return FileResponse(
        BASE_DIR / "style.css",
        media_type="text/css",
        headers={"Cache-Control": "no-store"}
    )


@app.get("/script.js")
def get_script():
    return FileResponse(
        BASE_DIR / "script.js",
        media_type="application/javascript"
    )


@app.get("/health")
def health():
    return {
        "status": "running",
        "model_loaded": True
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image.")

    contents = await file.read()

    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image must be smaller than 10 MB.")

    image_array = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(status_code=400, detail="Unable to read the image.")

    # Convert BGR to RGB
    image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

    # Resize to the model's expected input size
    image = cv2.resize(image, (160, 160))

    # Normalize pixel values
    image = image.astype("float32") / 255.0

    # Add batch dimension
    image = np.expand_dims(image, axis=0)

    prediction = model.predict(image, verbose=0)
    score = float(np.asarray(prediction).reshape(-1)[0])

    # Assumes sigmoid output: 0 = No Crack, 1 = Crack
    if score >= 0.5:
        result = "Crack Detected"
        confidence = score * 100
    else:
        result = "No Crack Detected"
        confidence = (1 - score) * 100

    return {
        "prediction": result,
        "confidence": round(confidence, 2),
        "score": round(score, 4)
    }
if __name__ == "__main__":
    print("Starting CrackVision...")

    threading.Timer(
        2,
        lambda: webbrowser.open("http://127.0.0.1:8000")
    ).start()

    if __name__ == "__main__":
    print("Starting CrackVision...")

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000,
        reload=False
    )