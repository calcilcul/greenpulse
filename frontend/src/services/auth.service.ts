import { apiRequest } from "./api";
import type { LoginPayload, RegisterPayload, TokenResponse, User } from "../types/api";

export const authService = {
  register(payload: RegisterPayload): Promise<TokenResponse> {
    return apiRequest<TokenResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  login(payload: LoginPayload): Promise<TokenResponse> {
    return apiRequest<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  loginDemo(): Promise<TokenResponse> {
    return apiRequest<TokenResponse>("/auth/demo", {
      method: "POST",
      skipAuth: true,
    });
  },
  me(): Promise<User> {
    return apiRequest<User>("/auth/me");
  },
};
