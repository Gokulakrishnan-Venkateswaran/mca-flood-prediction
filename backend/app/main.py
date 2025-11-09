from fastapi import FastAPI, HTTPException
from .schemas import PredictRequest, PredictResponse
from .train import train_synthetic, load_model_for_inference
from .data_utils import generate_synthetic_dataset, build_features_from_gee, grid_adjacency
from .config import MODEL_PATH, DEFAULT_GRID_SIZE, USE_GEE
import torch
import numpy as np
import logging

# Setup basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


app = FastAPI(title="MCA Flood Prediction API")

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = load_model_for_inference(model_path=MODEL_PATH, grid_size=DEFAULT_GRID_SIZE, device=device)

@app.get("/")
async def root():
    return {"app": "MCA Flood Prediction API", "status": "ok", "gpu": torch.cuda.is_available()}

@app.post("/train")
async def api_train(epochs: int = 8, grid_size: int = DEFAULT_GRID_SIZE):
    try:
        path = train_synthetic(save_path=MODEL_PATH, epochs=epochs, grid_size=grid_size, device=device.type)
    except Exception as e:
        logger.error(f"Training failed: {e}")
        raise HTTPException(status_code=500, detail=f"Training failed: {e}")
    return {"status": "trained", "path": path}

@app.post("/predict", response_model=PredictResponse)
async def predict(req: PredictRequest):
    grid_size = req.grid_size or DEFAULT_GRID_SIZE
    
    # 1. Try GEE if requested and enabled
    if USE_GEE and req.start_date and req.end_date:
        try:
            logger.info("Attempting to build features from GEE...")
            feats, meta = build_features_from_gee(req.start_date, req.end_date, grid_size, region=req.region)
            logger.info("GEE features successfully retrieved.")
            x = torch.from_numpy(feats).to(device)
            edge_index = torch.from_numpy(grid_adjacency(grid_size)).long().to(device)
            
            with torch.no_grad():
                preds = model(x, edge_index).cpu().numpy()
            
            return PredictResponse(grid_probs=preds.tolist(), grid_size=grid_size, meta=meta)

        except Exception as e:
            logger.error(f"GEE feature building failed. Falling back to synthetic data. Error: {e}")
            # Fall through to synthetic data generation
            pass

    # 2. Synthetic Fallback
    try:
        logger.info("Using synthetic data for prediction.")
        X, _ = generate_synthetic_dataset(num_samples=1, grid_size=grid_size, features=6, seed=req.seed or 0)
        x = torch.from_numpy(X[0]).to(device)
        edge_index = torch.from_numpy(grid_adjacency(grid_size)).long().to(device)
        
        with torch.no_grad():
            preds = model(x, edge_index).cpu().numpy()
            
        meta = {"synthetic": True}
        if USE_GEE and req.start_date and req.end_date:
             meta["warning"] = "GEE failed, using synthetic data."

        return PredictResponse(grid_probs=preds.tolist(), grid_size=grid_size, meta=meta)
    
    except Exception as e:
        logger.error(f"Synthetic prediction also failed: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")