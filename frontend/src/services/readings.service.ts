import { apiDownloadCsv, apiRequest } from "./api";
import type {
  HistoryResponse,
  PredictionResponse,
  ReadingResponse,
  ReadingSource,
  SensorInputPayload,
} from "../types/api";

export const readingsService = {
  predict(payload: SensorInputPayload): Promise<PredictionResponse> {
    return apiRequest<PredictionResponse>("/predict", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  createForPlant(plantId: number, payload: SensorInputPayload): Promise<ReadingResponse> {
    return apiRequest<ReadingResponse>(`/plants/${plantId}/readings`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  history(
    plantId: number,
    options?: { limit?: number; offset?: number; source?: ReadingSource }
  ): Promise<HistoryResponse> {
    const params = new URLSearchParams();
    if (options?.limit) params.set("limit", String(options.limit));
    if (options?.offset) params.set("offset", String(options.offset));
    if (options?.source) params.set("source", options.source);
    const qs = params.toString();
    return apiRequest<HistoryResponse>(`/plants/${plantId}/readings${qs ? `?${qs}` : ""}`);
  },
  exportCsv(plantId: number, plantName: string): Promise<void> {
    const safeName = plantName.toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
    return apiDownloadCsv(
      `/plants/${plantId}/readings/export`,
      `greenpulse_${safeName}_history.csv`
    );
  },
  markWatered(readingId: number): Promise<ReadingResponse> {
    return apiRequest<ReadingResponse>(`/readings/${readingId}/watered`, {
      method: "PATCH",
    });
  },
};
