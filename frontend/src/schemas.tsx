// frontend/src/schemas.ts

export interface Region {
    lon_min: number;
    lat_min: number;
    lon_max: number;
    lat_max: number;
}

export interface PredictRequest {
    grid_size: number;
    seed: number;
    start_date?: string;
    end_date?: string;
    region?: Region;
}

// Full MetaData structure (based on what the backend likely returns)
export interface MetaData {
    grid_size: number;
    use_gee: boolean;
    start_date: string;
    end_date: string;
    warning?: string; // Included for synthetic data warnings
    synthetic?: boolean;
}

export interface PredictResponse {
    grid_probs: number[];
    
    // 💡 FIX: Added grid_bounds, essential for GeoJSON rendering in MapViewPage.tsx
    // grid_bounds is an array of bounds, where each bound is an array of two points: 
    // [[lon_min, lat_min], [lon_max, lat_max]]
    grid_bounds: [number, number][][]; 
    
    // The backend returns grid_size in the MetaData, but including it here for clarity/compatibility:
    grid_size: number; 
    
    // 💡 FIX: Changed 'meta' type from 'any' to the structured MetaData interface.
    meta?: MetaData; 
}