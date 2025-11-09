from pydantic import BaseModel
from typing import List, Optional

class Region(BaseModel):
    lon_min: float = 77.0
    lat_min: float = 19.0
    lon_max: float = 79.0
    lat_max: float = 21.0


class PredictRequest(BaseModel):
    # grid_size: NxN grid
    grid_size: int = 16
    # If using GEE hooks, optional date/time/window or seed for synthetic data
    start_date: Optional[str] = None  # YYYY-MM-DD
    end_date: Optional[str] = None
    seed: Optional[int] = 0
    region: Optional[Region] = None # Added for custom region

class PredictResponse(BaseModel):
    grid_probs: List[float]
    grid_size: int
    meta: Optional[dict] = None