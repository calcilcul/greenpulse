import { apiRequest } from "./api";
import type { ProfileUpdatePayload, User } from "../types/api";

export const profileService = {
  get(): Promise<User> {
    return apiRequest<User>("/profile");
  },
  update(payload: ProfileUpdatePayload): Promise<User> {
    return apiRequest<User>("/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};
