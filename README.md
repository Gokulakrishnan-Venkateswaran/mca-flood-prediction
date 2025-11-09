# AI-Powered Early Flood Prediction — Code & Demo

This repository contains a demo application for "AI-Powered Early Flood Prediction Using Satellite Data and Graph Neural Networks".

- **Backend (FastAPI):** GNN model (PyTorch) for prediction, with real data fetching via Google Earth Engine (GEE) or synthetic fallback.
- **Frontend (React/TypeScript/Bootstrap):** Multi-page application with a Home view, Map Demo view, and Chart Visualization view.

---

## Prerequisites

- Python 3.10+
- Node 16+ and npm
- **Docker & docker-compose (Recommended)**
- (Optional for real satellite data) Google Earth Engine account and authenticated credentials.

---

## Setup & Run (Using Docker-Compose)

1.  **Build and Run Containers:**
    ```bash
    docker-compose up --build
    ```
    - The backend will run on `http://localhost:8000`.
    - The frontend (development server) will run on `http://localhost:3000`.

2.  **Initial Training (Optional but Recommended):**
    Before making predictions, you should train the model with synthetic data (as the initial model is untrained):
    ```bash
    curl -X POST "http://localhost:8000/train"
    ```

## Notes on GEE (Real Data)

If you use the "Use GEE (Real Data)" option on the frontend, the backend will attempt to authenticate and download data. If GEE fails (e.g., authentication, network timeout, quota limit), the API will gracefully fall back to synthetic data and return a warning in the response metadata instead of a 500 error.