import axios from "axios";
import { PredictRequest, PredictResponse, Region } from "./schemas";

export async function predictGrid(grid_size: number, seed: number, start_date?: string, end_date?: string, region?: Region) {
  const payload: PredictRequest = { grid_size, seed };
  if (start_date) {
    payload.start_date = start_date;
  }
  if (end_date) {
    payload.end_date = end_date;
  }
  if (region) {
    payload.region = region;
  }
  const resp = await axios.post("/api/predict", payload);
  return resp.data as PredictResponse;
}