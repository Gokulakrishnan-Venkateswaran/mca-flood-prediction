# backend/app/data_utils.py
import numpy as np
from .config import DEFAULT_GRID_SIZE, DEFAULT_REGION
from typing import Tuple
from .schemas import Region # Import Region
from typing import Tuple, Optional, Dict, Any 

try:
    import rasterio
    RASTERIO_AVAILABLE = True
except Exception:
    RASTERIO_AVAILABLE = False

from .gee_utils import get_sentinel1_backscatter, get_sentinel2_ndwi, EE_AVAILABLE, initialize_ee

def grid_adjacency(grid_size: int):
    rows = []
    cols = []
    for r in range(grid_size):
        for c in range(grid_size):
            idx = r * grid_size + c
            for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
                rr = r + dr
                cc = c + dc
                if 0 <= rr < grid_size and 0 <= cc < grid_size:
                    nidx = rr * grid_size + cc
                    rows.append(idx)
                    cols.append(nidx)
    edge_index = np.vstack([np.array(rows, dtype=np.int64), np.array(cols, dtype=np.int64)])
    return edge_index

def sample_region_to_grid(arr: np.ndarray, grid_size: int) -> np.ndarray:
    """
    Resample array (2D) into grid_size x grid_size by averaging blocks.
    """
    h, w = arr.shape
    # pad if necessary
    h_pad = (grid_size - (h % grid_size)) % grid_size
    w_pad = (grid_size - (w % grid_size)) % grid_size
    if h_pad or w_pad:
        arr = np.pad(arr, ((0,h_pad),(0,w_pad)), mode='reflect')
        h, w = arr.shape
    # block reduce
    h_step = h // grid_size
    w_step = w // grid_size
    grid = np.zeros((grid_size, grid_size), dtype=np.float32)
    for i in range(grid_size):
        for j in range(grid_size):
            block = arr[i*h_step:(i+1)*h_step, j*w_step:(j+1)*w_step]
            grid[i,j] = np.nanmean(block)
    return grid

def generate_synthetic_dataset(num_samples=200, grid_size=16, features=6, seed=0):
    """
    Generate synthetic spatio-temporal graph data for demo without GEE.
    Returns X: (N, nodes, features), y: (N, nodes)
    """
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(num_samples, grid_size*grid_size, features)).astype(np.float32)
    labels = []
    for i in range(num_samples):
        base = rng.random(size=(grid_size, grid_size))
        bias = np.linspace(0, 1, grid_size)
        bias2 = np.outer(bias, bias)
        prob = (base + bias2) / 2.0
        labels.append((prob > 0.6).astype(np.int64).reshape(-1))
    labels = np.stack(labels, axis=0)
    return X, labels

def build_features_from_gee(start_date: str, end_date: str, grid_size:int, region:Optional[Region]=None) -> Tuple[np.ndarray, dict]:
    """
    Try to download real satellite layers via GEE and aggregate to grid cells.
    Returns features: shape (nodes, feats) and meta dict.
    If GEE is unavailable or fails, raise an exception.
    """
    if not EE_AVAILABLE:
        raise RuntimeError("GEE not available")
        
    # Convert Pydantic Region object or use default
    region_dict: Dict[str, Any] = region.dict() if region else DEFAULT_REGION 
    
    # Sentinel-1 backscatter (VV)
    s1 = get_sentinel1_backscatter(start_date, end_date, region=region_dict, band='VV', scale=250)
    ndwi = get_sentinel2_ndwi(start_date, end_date, region=region_dict, scale=100)
    # Ensure same shape (resample small demo region)
    # Convert to grid features
    s1g = sample_region_to_grid(s1, grid_size)
    ndwig = sample_region_to_grid(ndwi, grid_size)
    # Example: other synthetic features - normalized row/col indices, elevation placeholder
    idx_mat = np.indices((grid_size, grid_size)).astype(np.float32)
    r = idx_mat[0] / grid_size
    c = idx_mat[1] / grid_size
    # 6 Features: S1-VV, NDWI, Row Index, Col Index, Abs(R-C), Avg(S1+NDWI)
    feat_stack = np.stack([s1g, ndwig, r, c, np.abs(r-c), (s1g+ndwig)/2.0], axis=-1)
    nodes = grid_size*grid_size
    feats = feat_stack.reshape(nodes, feat_stack.shape[-1])
    meta = {"region": region_dict, "start_date": start_date, "end_date": end_date}
    return feats.astype(np.float32), meta
