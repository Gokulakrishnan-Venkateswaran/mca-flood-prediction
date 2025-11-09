# backend/app/train.py
import torch
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
import numpy as np
import os
from .data_utils import generate_synthetic_dataset, grid_adjacency
from .model import GNNNodePredictor
from .config import MODEL_PATH

def train_synthetic(save_path=MODEL_PATH, epochs=12, grid_size=16, device='cpu'):
    X, y = generate_synthetic_dataset(num_samples=400, grid_size=grid_size, features=6, seed=42)
    X_t = torch.from_numpy(X)  # [N, nodes, feat]
    y_t = torch.from_numpy(y).float()
    ds = TensorDataset(X_t, y_t)
    loader = DataLoader(ds, batch_size=8, shuffle=True)
    edge_index = torch.from_numpy(grid_adjacency(grid_size)).long().to(device)
    model = GNNNodePredictor(in_channels=X.shape[-1], hidden=64, num_layers=2).to(device)
    opt = optim.Adam(model.parameters(), lr=1e-3)
    loss_fn = torch.nn.BCELoss()
    for epoch in range(epochs):
        model.train()
        total = 0.0
        for xb, yb in loader:
            B = xb.shape[0]
            xb = xb.to(device)
            yb = yb.to(device)
            opt.zero_grad()
            batch_losses = []
            for i in range(B):
                xi = xb[i]
                yi = yb[i]
                preds = model(xi, edge_index)
                loss = loss_fn(preds, yi)
                batch_losses.append(loss)
            loss = torch.stack(batch_losses).mean()
            loss.backward()
            opt.step()
            total += loss.item()
        print(f"Epoch {epoch+1}/{epochs} loss={total:.4f}")
    os.makedirs(os.path.dirname(save_path) or ".", exist_ok=True)
    torch.save(model.state_dict(), save_path)
    print("Saved model to", save_path)
    return save_path

def load_model_for_inference(model_path=MODEL_PATH, grid_size=16, device='cpu'):
    model = GNNNodePredictor(in_channels=6, hidden=64, num_layers=2).to(device)
    if os.path.exists(model_path):
        model.load_state_dict(torch.load(model_path, map_location=device))
    model.eval()
    return model
