import { apiRequest } from "./api";
import type { SettingsUpdatePayload, SettingsWithPreviewResponse } from "../types/api";

export const settingsService = {
  get(): Promise<SettingsWithPreviewResponse> {
    return apiRequest<SettingsWithPreviewResponse>("/settings");
  },
  update(payload: SettingsUpdatePayload): Promise<SettingsWithPreviewResponse> {
    return apiRequest<SettingsWithPreviewResponse>("/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  reset(): Promise<SettingsWithPreviewResponse> {
    return apiRequest<SettingsWithPreviewResponse>("/settings/reset", { method: "POST" });
  },
};
