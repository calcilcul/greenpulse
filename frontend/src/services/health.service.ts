import { apiRequest } from "./api";
import type { HealthResponse } from "../types/api";

export const healthService = {
  check(): Promise<HealthResponse> {
    return apiRequest<HealthResponse>("/health", { skipAuth: true });
  },
};
