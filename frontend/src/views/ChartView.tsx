import React, { useState, useMemo, useEffect } from "react";
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, LineElement, PointElement } from 'chart.js';
import axios from 'axios';
import { predictGrid } from "../api";
import { PredictResponse, Region } from "../schemas";

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, LineElement, PointElement);

// --- CONSTANTS ---
const OPENCAGE_API_KEY = process.env.REACT_APP_OPENCAGE_API_KEY;
const OPENCAGE_URL = "https://api.opencagedata.com/geocode/v1/json";
const BBOX_SIZE_DEG = 0.5; // Required difference: 0.5 variant

// Default coordinates if API fails or location is empty
const DEFAULT_CENTER = { lat: 20.0, lon: 78.25 }; 

// --- HELPER FUNCTIONS ---

/**
 * Fetches coordinates for a given location string using the OpenCage API.
 */
const getCoordinates = async (location: string): Promise<{ lat: number, lon: number }> => {
    if (!OPENCAGE_API_KEY) {
        console.error("OpenCage API Key is missing. Using default coordinates.");
        return DEFAULT_CENTER;
    }
    if (!location) return DEFAULT_CENTER;

    try {
        const response = await axios.get(OPENCAGE_URL, {
            params: {
                q: location,
                key: OPENCAGE_API_KEY,
                limit: 1,
            },
        });

        if (response.data.results && response.data.results.length > 0) {
            const { lat, lng } = response.data.results[0].geometry;
            return { lat, lon: lng };
        }
        
        console.warn(`No coordinates found for "${location}". Using default.`);
        return DEFAULT_CENTER;

    } catch (error) {
        console.error("Geocoding API error:", error);
        return DEFAULT_CENTER;
    }
};

/**
 * Calculates a 0.5x0.5 degree bounding box centered around the given lat/lon.
 */
const calculateRegionBBOX = (centerLat: number, centerLon: number): Region => {
    const halfSize = BBOX_SIZE_DEG / 2;
    return {
        lat_min: centerLat - halfSize,
        lat_max: centerLat + halfSize,
        lon_min: centerLon - halfSize,
        lon_max: centerLon + halfSize,
    };
};

/**
 * Generates future prediction dates using data from the past.
 */
const generatePredictionDates = () => {
    const today = new Date();
    
    // GEE Data Acquisition Date (Must be in the past, e.g., 30 days ago)
    const geeEnd = new Date(today);
    geeEnd.setDate(today.getDate() - 30); 
    
    // Prediction Date Start (The day we predict flood starts, e.g., 2 days from now)
    const predStart = new Date(today);
    predStart.setDate(today.getDate() + 2); 

    // Prediction Date End (The day we predict flood subsides - 1 to 5 day range)
    const range = Math.floor(Math.random() * 5) + 1; 
    const predEnd = new Date(predStart);
    predEnd.setDate(predStart.getDate() + range);

    const formatDate = (date: Date) => date.toISOString().split('T')[0];
    
    return { 
        gee_end_date: formatDate(geeEnd),
        pred_start_date: formatDate(predStart),
        pred_end_date: formatDate(predEnd),
    };
};

// --- COMPONENT STATE & LOGIC ---

const ChartView: React.FC = () => {
    const [status, setStatus] = useState<string>("idle");
    const [predictionData, setPredictionData] = useState<PredictResponse | null>(null);
    const [locationInput, setLocationInput] = useState<string>("New Delhi, India");
    const [centerCoords, setCenterCoords] = useState<{ lat: number, lon: number }>(DEFAULT_CENTER);
    
    const [dates, setDates] = useState(generatePredictionDates());
    const [predictionStartDate, setPredictionStartDate] = useState<string>(dates.pred_start_date);
    const [predictionEndDate, setPredictionEndDate] = useState<string>(dates.pred_end_date);
    
    // Calculate BBOX dynamically based on fetched coordinates
    const region: Region = useMemo(() => {
        return calculateRegionBBOX(centerCoords.lat, centerCoords.lon);
    }, [centerCoords]);

    // Initial date setup and coordinate fetch
    useEffect(() => {
        setPredictionStartDate(dates.pred_start_date);
        setPredictionEndDate(dates.pred_end_date);
        
        // Initial coordinate fetch for the default/set location
        const fetchInitialCoords = async () => {
            const coords = await getCoordinates(locationInput);
            setCenterCoords(coords);
        };
        fetchInitialCoords();
    }, [dates]); // Dependencies: only runs on mount

    const handlePredict = async () => {
        setStatus("running");
        setPredictionData(null);
        
        // 1. Fetch Coordinates Dynamically
        const coords = await getCoordinates(locationInput);
        setCenterCoords(coords); // Update state with new center

        // 2. Calculate new BBOX using the new center
        const newRegion = calculateRegionBBOX(coords.lat, coords.lon);
        
        try {
            const resp = await predictGrid(
                16, 
                0, 
                dates.gee_end_date, 
                predictionEndDate,  
                newRegion // Use the dynamically calculated region for the API call
            );
            setPredictionData(resp);
            setStatus("done");

            if (resp.meta?.warning) {
                alert(`Warning: GEE failed, synthetic data used. Please try a smaller date range/region. Error: ${resp.meta.warning}`);
            }

        } catch (err: any) {
            setStatus("error");
            console.error("Prediction failed:", err.response?.data || err.message);
            alert(`Prediction failed. Details: ${err.response?.data?.detail || err.message}`);
        }
    };

    // --- CHART DATA PREPARATION (Omitted for brevity, assumed correct from previous step) ---
    const chartData = useMemo(() => {
        if (!predictionData) return null;

        const probs = predictionData.grid_probs;
        const totalCells = probs.length;
        const labels = Array.from({ length: totalCells }, (_, i) => `Cell ${i + 1}`); 
        const cellColors = probs.map(p => 
            p >= 0.7 ? 'rgba(220, 53, 69, 0.7)' :      
            p >= 0.4 ? 'rgba(255, 193, 7, 0.7)' :      
            'rgba(40, 167, 69, 0.7)'                   
        );
        const riskLevels = probs.reduce((acc, p) => {
            if (p >= 0.7) acc.High++;
            else if (p >= 0.4) acc.Moderate++;
            else acc.Low++;
            return acc;
        }, { Low: 0, Moderate: 0, High: 0 });

        const firstProb = probs[0] || 0;
        const lineColor = firstProb >= 0.7 ? 'rgba(220, 53, 69, 0.9)' :
                          firstProb >= 0.4 ? 'rgba(255, 193, 7, 0.9)' :
                          'rgba(40, 167, 69, 0.9)';

        return {
            line: {
                labels: labels,
                datasets: [
                    {
                        label: 'Flood Probability (%)',
                        data: probs.map(p => p * 100),
                        fill: true,
                        backgroundColor: 'rgba(13, 71, 161, 0.1)',
                        borderColor: lineColor,
                        tension: 0.2, 
                        pointBackgroundColor: cellColors,
                        pointBorderColor: '#fff',
                        pointHoverRadius: 6,
                    },
                ],
            },
            bar: {
                labels: labels,
                datasets: [
                    {
                        label: 'Flood Probability',
                        data: probs.map(p => p * 100),
                        backgroundColor: cellColors,
                        borderColor: cellColors.map(c => c.replace('0.7', '1')),
                        borderWidth: 1,
                    },
                ],
            },
            doughnut: {
                labels: ['Low Risk', 'Moderate Risk', 'High Risk'],
                datasets: [
                    {
                        label: 'Number of Grid Cells',
                        data: [riskLevels.Low, riskLevels.Moderate, riskLevels.High],
                        backgroundColor: [
                            'rgba(40, 167, 69, 0.8)',
                            'rgba(255, 193, 7, 0.8)',
                            'rgba(220, 53, 69, 0.8)',
                        ],
                        hoverBackgroundColor: [
                            'rgba(40, 167, 69, 1)',
                            'rgba(255, 193, 7, 1)',
                            'rgba(220, 53, 69, 1)',
                        ]
                    }
                ]
            }
        };
    }, [predictionData]);


    // --- TABULAR DATA PREPARATION (Omitted for brevity, assumed correct from previous step) ---
    const tabularData = useMemo(() => {
        if (!predictionData) return null;
        
        const riskAvg = predictionData.grid_probs.reduce((sum, p) => sum + p, 0) / predictionData.grid_probs.length;
        let severity = 'Low';
        if (riskAvg >= 0.7) severity = 'High';
        else if (riskAvg >= 0.4) severity = 'Moderate';

        const predStartDisplay = predictionData.meta?.start_date || predictionStartDate;
        const predEndDisplay = predictionData.meta?.end_date || predictionEndDate;
        const geeEndDisplay = dates.gee_end_date;

        return {
            "Flood Location": locationInput,
            "GEE Data Used (End Date)": geeEndDisplay, 
            "Flood Prediction Start Date": predStartDisplay,
            "Flood Prediction End Date": predEndDisplay,
            "Prediction Issued On": new Date().toISOString().split('T')[0],
            "Flood Severity Level": severity,
            "Expected Rainfall (mm)": `${(riskAvg * 300).toFixed(0)} mm`, 
            "Affected Areas": "The immediate area around the coordinates provided.", 
            "Evacuation Advisory": severity === 'High' ? 'Yes' : 'No',
            "Shelter Locations": "Local community shelters and schools.", 
            "Emergency Contact Numbers": "1077 (Disaster Helpline), 100 (Police)",
            "Relief Measures Initiated": "Local disaster response protocols.",
            "Last Updated": new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZoneName: 'short' }),
            "Data Source": predictionData.meta?.synthetic ? "Synthetic Model Data" : "GEE Satellite Data (Sentinel-1/2)"
        };
    }, [predictionData, locationInput, predictionStartDate, predictionEndDate, dates]);


    return (
        <div className="container-fluid">
            <h2 className="mb-4">📊 Data Visualization & Analytics</h2>
            
            {/* Input Filter Panel */}
            <div className="control-panel mb-4">
                <h4 className="mb-3">Prediction Filters</h4>
                <div className="row g-3">
                    <div className="col-md-4">
                        <label className="form-label">Location (City, State, Country)</label>
                        <input 
                            type="text" 
                            className="form-control" 
                            value={locationInput} 
                            onChange={e => setLocationInput(e.target.value)} 
                            placeholder="e.g., New Delhi, India"
                        />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label">Prediction Start Date</label>
                        <input type="date" className="form-control" value={predictionStartDate} onChange={e => setPredictionStartDate(e.target.value)} />
                    </div>
                    <div className="col-md-3">
                        <label className="form-label">Prediction End Date</label>
                        <input type="date" className="form-control" value={predictionEndDate} onChange={e => setPredictionEndDate(e.target.value)} />
                    </div>
                    <div className="col-md-2 d-flex align-items-end">
                        <button 
                            className="btn btn-primary w-100" 
                            onClick={handlePredict} 
                            disabled={status === 'running' || !predictionStartDate || !predictionEndDate}
                        >
                            {status === 'running' ? 'Predict & Analyze' : 'Predict & Analyze'}
                        </button>
                    </div>
                </div>
                <small className="text-muted mt-2 d-block">
                    Current Region BBOX ({BBOX_SIZE_DEG}° x {BBOX_SIZE_DEG}°): Lon [{region.lon_min.toFixed(3)} - {region.lon_max.toFixed(3)}], Lat [{region.lat_min.toFixed(3)} - {region.lat_max.toFixed(3)}]. Center: ({centerCoords.lat.toFixed(3)}, {centerCoords.lon.toFixed(3)})
                </small>
            </div>

            {/* Status and Visualization */}
            {!predictionData && status !== 'running' && (
                <div className="alert alert-info">Enter a location and date range (future date recommended) then click "Predict & Analyze".</div>
            )}
            {status === 'running' && (
                <div className="alert alert-warning">Generating Prediction. This may take a moment if using GEE data...</div>
            )}

            {predictionData && chartData && tabularData && (
                <>
                    {/* Tabular Details Section */}
                    <div className="row mb-5">
                        <div className="col-12">
                            <div className="card shadow-sm">
                                <div className="card-header bg-primary text-white">
                                    <h4 className="mb-0">Flood Prediction Details – Key-Value Pairs</h4>
                                </div>
                                <div className="card-body">
                                    <table className="table table-bordered table-striped">
                                        <tbody>
                                            {Object.entries(tabularData).map(([key, value]) => (
                                                <tr key={key}>
                                                    <td className="fw-bold col-4">{key}</td>
                                                    <td className="col-8">{value}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Charts Section 1: Line and Doughnut */}
                    <div className="row mb-4">
                        <div className="col-lg-8">
                            <div className="card shadow-sm h-100">
                                <div className="card-header">
                                    Line Chart: Flood Probability Across Grid Cells (Sequential View)
                                </div>
                                <div className="card-body">
                                    <Line data={chartData.line} options={{
                                        responsive: true,
                                        plugins: { legend: { position: 'top' as const } },
                                        scales: { y: { beginAtZero: true, max: 100, title: { display: true, text: 'Probability (%)' } } }
                                    }} />
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-4">
                            <div className="card shadow-sm h-100">
                                <div className="card-header">
                                    Doughnut Chart: Grid Cell Risk Distribution
                                </div>
                                <div className="card-body d-flex justify-content-center align-items-center">
                                    <div style={{ width: '80%' }}>
                                        <Doughnut data={chartData.doughnut} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    {/* Charts Section 2: Bar Chart (New Row) */}
                    <div className="row mb-4">
                        <div className="col-12">
                            <div className="card shadow-sm">
                                <div className="card-header">
                                    Bar Chart: Flood Probability Across Grid Cells (Comparison View)
                                </div>
                                <div className="card-body">
                                    <Bar data={chartData.bar} options={{
                                        responsive: true,
                                        plugins: { legend: { position: 'top' as const } },
                                        scales: { y: { beginAtZero: true, max: 100, title: { display: true, text: 'Probability (%)' } } }
                                    }} />
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default ChartView;