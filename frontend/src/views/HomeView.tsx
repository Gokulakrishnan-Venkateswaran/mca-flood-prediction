import React from "react";

type Props = {
    onDemoStart: () => void;
};

const HomeView: React.FC<Props> = ({ onDemoStart }) => {
    return (
        <div className="p-5 mb-4 bg-light rounded-3 jumbotron">
            <div className="container-fluid py-5">
                <h1 className="display-5 fw-bold">AI Flood Prediction using GNNs</h1>
                <p className="col-md-8 fs-4">
                    This demonstration uses a Graph Neural Network (GNN) model to predict flood probability across a geographical grid. The model can utilize **synthetic data** or fetch **real-time satellite imagery** (Sentinel-1 SAR and Sentinel-2 NDWI) via Google Earth Engine (GEE).
                </p>
                
                <h5 className="mt-4">Key Features:</h5>
                <ul>
                    <li>🛰️ **Data Sources:** Synthetic data for offline demo, or live Sentinel satellite data (via GEE).</li>
                    <li>🧠 **Model:** Graph Convolutional Network (GCN) for spatio-temporal prediction.</li>
                    <li>🗺️ **Visualization:** Leaflet map to show predicted flood probabilities per grid cell.</li>
                </ul>
                
                <button className="btn btn-primary btn-lg mt-3" type="button" onClick={onDemoStart}>
                    Start Map Demo
                </button>
            </div>
        </div>
    );
};

export default HomeView;