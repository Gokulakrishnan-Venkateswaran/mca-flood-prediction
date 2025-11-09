import React, { useState } from "react";
import { PredictRequest } from "../schemas";

type Props = {
  gridSize: number;
  setGridSize: (g: number) => void;
  seed: number;
  setSeed: (s: number) => void;
  onPredict: (req: PredictRequest) => void;
  status: string;
};

const Controls: React.FC<Props> = ({ gridSize, setGridSize, seed, setSeed, onPredict, status }) => {
  const [useGEE, setUseGEE] = useState<boolean>(true);
  const [start, setStart] = useState<string>("2024-01-10");
  const [end, setEnd] = useState<string>("2024-01-15");
  const [lonMin, setLonMin] = useState<number>(78.0);
  const [latMin, setLatMin] = useState<number>(20.0);
  const [lonMax, setLonMax] = useState<number>(78.5);
  const [latMax, setLatMax] = useState<number>(20.5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const req: PredictRequest = {
        grid_size: gridSize,
        seed: seed,
        start_date: useGEE ? start : undefined,
        end_date: useGEE ? end : undefined,
        region: useGEE ? { lon_min: lonMin, lat_min: latMin, lon_max: lonMax, lat_max: latMax } : undefined
    };
    onPredict(req);
  };

  return (
    <div className="control-panel">
        <h4 className="mb-3">Prediction Settings</h4>
        <form onSubmit={handleSubmit}>
            <div className="row g-3 align-items-end">
                {/* Grid & Seed */}
                <div className="col-md-2 col-sm-6">
                    <label className="form-label">Grid Size (NxN)</label>
                    <input type="number" className="form-control" value={gridSize} onChange={e => setGridSize(parseInt(e.target.value || "16"))} min={8} max={64} />
                </div>
                <div className="col-md-2 col-sm-6">
                    <label className="form-label">Synthetic Seed</label>
                    <input type="number" className="form-control" value={seed} onChange={e => setSeed(parseInt(e.target.value || "0"))} />
                </div>

                {/* GEE Checkbox */}
                <div className="col-md-2 col-sm-6 d-flex align-items-center">
                    <div className="form-check form-switch mt-md-4">
                        <input className="form-check-input" type="checkbox" role="switch" checked={useGEE} onChange={e => setUseGEE(e.target.checked)} id="useGeeSwitch" />
                        <label className="form-check-label" htmlFor="useGeeSwitch">Use GEE (Real Data)</label>
                    </div>
                </div>

                {useGEE && (
                    <>
                        {/* Date Range */}
                        <div className="col-md-2 col-sm-6">
                            <label className="form-label">Start Date</label>
                            <input type="date" className="form-control" value={start} onChange={e => setStart(e.target.value)} required={useGEE} />
                        </div>
                        <div className="col-md-2 col-sm-6">
                            <label className="form-label">End Date</label>
                            <input type="date" className="form-control" value={end} onChange={e => setEnd(e.target.value)} required={useGEE} />
                        </div>
                        {/* Region BBOX (Advanced filter) */}
                        <div className="col-12 mt-3">
                            <h6 className="mb-2">Region Bounding Box (Lat/Lon)</h6>
                            <div className="row g-2">
                                <div className="col-3"><input type="number" step="0.1" className="form-control" placeholder="Lon Min" value={lonMin} onChange={e => setLonMin(parseFloat(e.target.value || "0"))} /></div>
                                <div className="col-3"><input type="number" step="0.1" className="form-control" placeholder="Lat Min" value={latMin} onChange={e => setLatMin(parseFloat(e.target.value || "0"))} /></div>
                                <div className="col-3"><input type="number" step="0.1" className="form-control" placeholder="Lon Max" value={lonMax} onChange={e => setLonMax(parseFloat(e.target.value || "0"))} /></div>
                                <div className="col-3"><input type="number" step="0.1" className="form-control" placeholder="Lat Max" value={latMax} onChange={e => setLatMax(parseFloat(e.target.value || "0"))} /></div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div className="d-flex justify-content-between align-items-center mt-4">
                <button type="submit" className="btn btn-primary btn-lg" disabled={status === 'running'}>
                    {status === 'running' ? 'Predicting...' : 'Run Prediction'}
                </button>
                <span className={`badge ${status === 'done' ? 'bg-success' : status === 'running' ? 'bg-warning text-dark' : status === 'error' ? 'bg-danger' : 'bg-secondary'}`}>
                    Status: {status}
                </span>
            </div>
        </form>
    </div>
  );
};

export default Controls;