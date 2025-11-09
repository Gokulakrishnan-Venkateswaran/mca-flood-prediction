# backend/app/model.py
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch_geometric.nn import GCNConv

class GNNNodePredictor(nn.Module):
    """
    A simple per-node predictor:
    - optional MLP encoder
    - several GCN layers
    - optional temporal LSTM can be added for sequences (not used in minimal demo)
    """
    def __init__(self, in_channels, hidden=64, num_layers=2):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Linear(in_channels, hidden),
            nn.ReLU(),
            nn.Linear(hidden, hidden)
        )
        self.convs = nn.ModuleList()
        for _ in range(num_layers):
            self.convs.append(GCNConv(hidden, hidden))
        self.out = nn.Linear(hidden, 1)

    def forward(self, x, edge_index):
        x = self.encoder(x)
        for conv in self.convs:
            x = conv(x, edge_index)
            x = F.relu(x)
        logits = self.out(x).squeeze(-1)
        probs = torch.sigmoid(logits)
        return probs
