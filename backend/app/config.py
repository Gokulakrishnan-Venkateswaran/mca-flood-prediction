import os
# Model save path
MODEL_PATH = os.environ.get("MODEL_PATH", "backend_model.pth")
# Default grid size used by frontend
DEFAULT_GRID_SIZE = int(os.environ.get("DEFAULT_GRID_SIZE", 16))
# Earth Engine settings
USE_GEE = os.environ.get("USE_GEE", "true").lower() in ("1", "true", "yes")
# Satellite defaults (Updated to match schemas)
DEFAULT_REGION = {
    "lon_min": 77.0,
    "lat_min": 19.0,
    "lon_max": 79.0,
    "lat_max": 21.0
}