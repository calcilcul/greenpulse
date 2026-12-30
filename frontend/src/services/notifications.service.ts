import { apiRequest } from "./api";
import type {
  MarkAllReadResponse,
  NotificationListResponse,
  NotificationItem,
} from "../types/api";

export const notificationsService = {
  list(options?: { unreadOnly?: boolean; limit?: number }): Promise<NotificationListResponse> {
    const params = new URLSearchParams();
    if (options?.unreadOnly) params.set("unread_only", "true");
    if (options?.limit) params.set("limit", String(options.limit));
    const qs = params.toString();
    return apiRequest<NotificationListResponse>(`/notifications${qs ? `?${qs}` : ""}`);
  },
  markRead(id: number): Promise<NotificationItem> {
    return apiRequest<NotificationItem>(`/notifications/${id}/read`, { method: "PATCH" });
  },
  markAllRead(): Promise<MarkAllReadResponse> {
    return apiRequest<MarkAllReadResponse>("/notifications/read-all", { method: "PATCH" });
  },
};
