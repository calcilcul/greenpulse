import { apiRequest } from "./api";
import type {
  DeviceKeyResponse,
  Plant,
  PlantCreatePayload,
  PlantUpdatePayload,
} from "../types/api";

export const plantsService = {
  list(): Promise<Plant[]> {
    return apiRequest<Plant[]>("/plants");
  },
  get(id: number): Promise<Plant> {
    return apiRequest<Plant>(`/plants/${id}`);
  },
  create(payload: PlantCreatePayload): Promise<Plant> {
    return apiRequest<Plant>("/plants", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: number, payload: PlantUpdatePayload): Promise<Plant> {
    return apiRequest<Plant>(`/plants/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  remove(id: number): Promise<void> {
    return apiRequest<void>(`/plants/${id}`, { method: "DELETE" });
  },
  activate(id: number): Promise<Plant> {
    return apiRequest<Plant>(`/plants/${id}/activate`, { method: "POST" });
  },
  generateDeviceKey(id: number): Promise<DeviceKeyResponse> {
    return apiRequest<DeviceKeyResponse>(`/plants/${id}/device-key`, { method: "POST" });
  },
};
