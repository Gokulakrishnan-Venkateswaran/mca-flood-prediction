import React, { useEffect, useRef } from "react";
import L from "leaflet";
import 'leaflet/dist/leaflet.css';

type Region = {
    lon_min: number;
    lat_min: number;
    lon_max: number;
    lat_max: number;
}

type MapViewProps = {
  gridSize: number;
  probs: number[] | null;
  meta: any; // Allow any type for meta
};

// ... Leaflet Icon Fix for Webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const MapView: React.FC<MapViewProps> = ({ gridSize, probs, meta }) => {
  const mapRef = useRef<InstanceType<typeof L.Map> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const defaultRegion: Region = { lon_min: 77.0, lat_min: 19.0, lon_max: 79.0, lat_max: 21.0 };
  const region: Region = meta?.region || defaultRegion;
  const initialCenter: [number, number] = [
    (region.lat_min + region.lat_max) / 2, 
    (region.lon_min + region.lon_max) / 2
  ];
  
  useEffect(() => {
    if (!containerRef.current) return;
    if (!mapRef.current) {
      const map = L.map(containerRef.current).setView(initialCenter, 6);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      mapRef.current = map;
    }
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    // Remove previous non-tile layers (the prediction grid)
    mapRef.current.eachLayer((layer: any) => {
      // @ts-ignore
      if (!layer.getTileUrl) {
        mapRef.current?.removeLayer(layer);
      }
    });

    if (!probs) {
        // Draw the region boundary if no probs, to show the area of interest
        const bounds: BoundsLiteralType = [[region.lat_min, region.lon_min], [region.lat_max, region.lon_max]];
        L.rectangle(bounds, {color: "#007bff", weight: 1, fill: false, dashArray: '5, 5'}).addTo(mapRef.current);
        mapRef.current.fitBounds(bounds);
        return;
    }

    // --- Draw Prediction Grid ---
    const bounds: BoundsLiteralType = [[region.lat_min, region.lon_min], [region.lat_max, region.lon_max]];
    const latSpan = region.lat_max - region.lat_min;
    const lonSpan = region.lon_max - region.lon_min;
    const rows = gridSize;
    const cols = gridSize;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const p = Math.max(0, Math.min(1, probs[idx] || 0));
        
        // Calculate cell boundaries
        const lat0 = region.lat_min + (r / rows) * latSpan;
        const lon0 = region.lon_min + (c / cols) * lonSpan;
        const lat1 = region.lat_min + ((r+1) / rows) * latSpan;
        const lon1 = region.lon_min + ((c+1) / cols) * lonSpan;
        
        // Color based on probability (Red for high flood chance)
        const color = `rgba(255, 0, 0, ${p * 0.9})`; // Darker red for higher probability
        const rect = L.rectangle([[lat0, lon0],[lat1, lon1]], {
            color: p > 0.5 ? '#ff0000' : '#ffaa00', // Border color only for higher probs
            weight: p > 0.5 ? 1 : 0, 
            fillOpacity: p * 0.75 // Stronger opacity for higher probs
        });
        rect.bindTooltip(`Flood Risk: ${(p*100).toFixed(1)}%`);
        rect.addTo(mapRef.current);
      }
    }
    
    mapRef.current.fitBounds(bounds);

  }, [probs, gridSize, meta]);

  return <div id="map" ref={containerRef} className="map-container" />;
};

export default MapView;