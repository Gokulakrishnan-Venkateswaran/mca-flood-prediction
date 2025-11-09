import React, { useState } from "react";
import MapView from "../components/MapView";
import Controls from "../components/Controls";
import { predictGrid } from "../api";
import { PredictRequest } from "../schemas";

const MapViewPage: React.FC = () => {
    const [gridSize, setGridSize] = useState<number>(16);
    const [seed, setSeed] = useState<number>(0);
    const [probs, setProbs] = useState<number[] | null>(null);
    const [status, setStatus] = useState<string>("idle");
    const [meta, setMeta] = useState<any>(null); // To store prediction metadata

    const onPredict = async (req: PredictRequest) => {
        setStatus("running");
        setProbs(null);
        setMeta(null);

        try {
            const resp = await predictGrid(req.grid_size, req.seed, req.start_date, req.end_date, req.region);
            setProbs(resp.grid_probs);
            setMeta(resp.meta);
            setStatus("done");

            if (resp.meta?.warning) {
                alert(`Prediction completed, but a warning occurred: ${resp.meta.warning}`);
            }

        } catch (err: any) {
            setStatus("error");
            console.error("Prediction failed:", err.response?.data || err.message);
            alert("Prediction failed. Check console and backend logs for details.");
        }
    };

    return (
        <div>
            <h2 className="mb-3">Map Prediction View</h2>
            <Controls
                gridSize={gridSize}
                setGridSize={setGridSize}
                seed={seed}
                setSeed={setSeed}
                onPredict={onPredict}
                status={status}
            />
            <div className="card map-view-card mt-3">
                <div className="card-body p-0">
                    <MapView gridSize={gridSize} probs={probs} meta={meta} />
                </div>
                {meta && (
                    <div className="card-footer text-muted small">
                        Prediction Info: {meta.synthetic ? 'Synthetic Data' : 'GEE Data'} | Region: [{meta.region?.lat_min.toFixed(2)}, {meta.region?.lon_min.toFixed(2)}] to [{meta.region?.lat_max.toFixed(2)}, {meta.region?.lon_max.toFixed(2)}] | Time: {meta.start_date || 'N/A'} - {meta.end_date || 'N/A'}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MapViewPage;