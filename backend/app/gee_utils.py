# backend/app/gee_utils.py
"""
Google Earth Engine (GEE) helper functions.

Prerequisites:
- Install earthengine-api: pip install earthengine-api
- Authenticate once: `earthengine authenticate` (or use service account)
"""

import numpy as np
import json
import tempfile
import os
import logging
import requests
import rasterio

try:
    import ee
    EE_AVAILABLE = True
except Exception:
    EE_AVAILABLE = False

from .config import DEFAULT_REGION

def initialize_ee():
    if not EE_AVAILABLE:
        raise RuntimeError("earthengine-api is not installed (pip install earthengine-api)")
    try:
        ee.Initialize()
    except Exception as e:
        # If not authenticated, user must run `earthengine authenticate` locally
        raise RuntimeError("Google Earth Engine not initialized. Run `earthengine authenticate`") from e

def bbox_from_region(region=None):
    region = region or DEFAULT_REGION
    # return [lon_min, lat_min, lon_max, lat_max]
    return [region["lon_min"], region["lat_min"], region["lon_max"], region["lat_max"]]

def get_sentinel1_backscatter(start_date, end_date, region=None, scale=250, band='VV'):
    """
    Returns a numpy array (mosaic) of Sentinel-1 backscatter for given region and date range.
    If no Sentinel-1 images are found or download fails, returns a zero array fallback.
    """
    if not EE_AVAILABLE:
        raise RuntimeError("earthengine-api not available")
    initialize_ee()

    bbox = bbox_from_region(region)
    geom = ee.Geometry.Rectangle(bbox)

    s1 = (ee.ImageCollection('COPERNICUS/S1_GRD')
          .filterBounds(geom)
          .filterDate(start_date, end_date)
          .filter(ee.Filter.eq('instrumentMode', 'IW'))
          .filter(ee.Filter.listContains('transmitterReceiverPolarisation', band))
          .select(band))

    count = s1.size().getInfo()
    if count == 0:
        logging.warning(f"No Sentinel-1 images found for {start_date}–{end_date}. Using zero fallback.")
        return np.zeros((64, 64), dtype=np.float32)

    img = s1.median().clip(geom)

    try:
        img_db = ee.Image.constant(10).multiply(img.log10())
    except Exception as e:
        logging.warning(f"Failed dB conversion, using raw image: {e}")
        img_db = img

    params = {
        'scale': scale,             # Larger scale = lower resolution = smaller download size
        'region': json.dumps(bbox),
        'format': 'GEO_TIFF',
    }

    try:
        url = img_db.getDownloadURL(params)
        resp = requests.get(url, stream=True, timeout=120)
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.tif')
        with open(tmp.name, 'wb') as f:
            for chunk in resp.iter_content(chunk_size=8192):
                f.write(chunk)

        with rasterio.open(tmp.name) as ds:
            arr = ds.read(1).astype(np.float32)
        os.unlink(tmp.name)
        return arr

    except Exception as e:
        logging.error(f"Error downloading or reading Sentinel-1 data: {e}")
        return np.zeros((64, 64), dtype=np.float32)


def get_sentinel2_ndwi(start_date, end_date, region=None, scale=10):
    """
    Compute NDWI from Sentinel-2: (Green - NIR) / (Green + NIR)
    """
    if not EE_AVAILABLE:
        raise RuntimeError("earthengine-api not available")
    initialize_ee()
    bbox = bbox_from_region(region)
    geom = ee.Geometry.Rectangle(bbox)
    s2 = ee.ImageCollection('COPERNICUS/S2_SR') \
        .filterBounds(geom) \
        .filterDate(start_date, end_date) \
        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 60)) \
        .select(['B3', 'B8'])  # B3=Green, B8=NIR
    img = s2.median().clip(geom)
    ndwi = img.normalizedDifference(['B3', 'B8']).rename('NDWI')
    params = {'scale': scale, 'region': json.dumps(bbox), 'format': 'GEO_TIFF'}
    url = ndwi.getDownloadURL(params)
    import requests, rasterio, tempfile, os
    resp = requests.get(url, stream=True, timeout=120)
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.tif')
    with open(tmp.name, 'wb') as f:
        for chunk in resp.iter_content(chunk_size=8192):
            f.write(chunk)
    with rasterio.open(tmp.name) as ds:
        arr = ds.read(1).astype(np.float32)
    try:
        os.unlink(tmp.name)
    except Exception:
        pass
    return arr
