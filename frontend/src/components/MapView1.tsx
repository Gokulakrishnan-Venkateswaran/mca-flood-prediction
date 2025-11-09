// frontend/src/components/MapView.tsx

import React, { useEffect, useRef } from "react";
import * as L from "leaflet";
import 'leaflet/dist/leaflet.css';

type MapViewProps = {
  gridSize: number;
  probs: number[] | null;
};

const MapView: React.FC<MapViewProps> = ({ gridSize, probs }) => {
  const mapRef = useRef<InstanceType<typeof L.Map> | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!mapRef.current) {
      const map = L.map(containerRef.current).setView([20.0, 78.0], 6);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18
      }).addTo(map);
      mapRef.current = map;
    }
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    // Remove previous non-tile layers
    mapRef.current.eachLayer((layer: any) => {
      // @ts-ignore
      if (!layer.getTileUrl) {
        mapRef.current?.removeLayer(layer);
      }
    });
    if (!probs) return;
    // Simple bounding box for demo area
    const bounds = [[19.0, 77.0], [21.0, 79.0]]; // sample bbox
    const latSpan = bounds[1][0] - bounds[0][0];
    const lonSpan = bounds[1][1] - bounds[0][1];
    const rows = gridSize;
    const cols = gridSize;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const p = Math.max(0, Math.min(1, probs[idx] || 0));
        const lat0 = bounds[0][0] + (r / rows) * latSpan;
        const lon0 = bounds[0][1] + (c / cols) * lonSpan;
        const lat1 = bounds[0][0] + ((r+1) / rows) * latSpan;
        const lon1 = bounds[0][1] + ((c+1) / cols) * lonSpan;
        const color = `rgba(255,0,0,${p})`;
        const rect = L.rectangle([[lat0, lon0],[lat1, lon1]], {color, weight:0, fillOpacity: p*0.8});
        rect.addTo(mapRef.current);
      }
    }
  }, [probs, gridSize]);

  return <div id="map" ref={containerRef} style={{height: "75vh"}} />;
};

export default MapView;