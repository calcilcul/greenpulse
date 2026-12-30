import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Cpu,
  ShieldAlert,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingSkeleton } from "../components/common/LoadingSkeleton";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useActivePlant } from "../hooks/useActivePlant";
import { notificationsService } from "../services/notifications.service";
import type { NotificationItem } from "../types/api";
import { formatDateTime } from "../utils/format";

function getNotifVisual(type: string) {
  switch (type) {
    case "guardrail_alert":
      return { icon: ShieldAlert, bg: "bg-[#F8D7DA] text-[#842029]", label: "Guardrail" };
    case "watering_needed":
      return { icon: AlertTriangle, bg: "bg-[#FFF3CD] text-[#8A4B08]", label: "Watering Alert" };
    case "watered_confirmed":
      return { icon: CheckCircle2, bg: "bg-[#D1E7DD] text-[#0F5132]", label: "Watered" };
    case "iot_ingested":
      return { icon: Cpu, bg: "bg-[#D1ECF1] text-[#0C5460]", label: "Wokwi IoT" };
    default:
      return { icon: Bell, bg: "bg-[#EEF2F0] text-[#4A5852]", label: "Info" };
  }
}

export function NotificationsPage() {
  const { refreshNotifications } = useActivePlant();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationsService.list({ unreadOnly, limit: 100 });
      setItems(res.items);
      setUnreadCount(res.unread_count);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.is_read) return;
    try {
      await notificationsService.markRead(item.id);
      await Promise.all([load(), refreshNotifications()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark notification as read.");
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await notificationsService.markAllRead();
      await Promise.all([load(), refreshNotifications()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark all notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            {unreadCount > 0
              ? `You have ${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}.`
              : "All caught up — zero unread alerts."}
          </p>
        </div>

        <Button
          variant="outline"
          isLoading={markingAll}
          disabled={unreadCount === 0}
          onClick={() => void handleMarkAll()}
          leftIcon={<CheckCheck className="h-4 w-4" />}
        >
          Mark all as read
        </Button>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setUnreadOnly(false)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            !unreadOnly ? "gp-btn-gradient text-white" : "gp-tile-soft text-[#4A5852]"
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setUnreadOnly(true)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            unreadOnly ? "gp-btn-gradient text-white" : "gp-tile-soft text-[#4A5852]"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {loading ? (
        <div className="space-y-3">
          <LoadingSkeleton className="h-24 rounded-3xl" />
          <LoadingSkeleton className="h-24 rounded-3xl" />
          <LoadingSkeleton className="h-24 rounded-3xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-7 w-7" />}
          title={unreadOnly ? "No unread notifications" : "No notifications yet"}
          description="Watering alerts, emergency guardrail warnings, watered confirmations, and IoT events will appear here."
        />
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const visual = getNotifVisual(item.type);
            const Icon = visual.icon;
            return (
              <Card
                key={item.id}
                padding="md"
                interactive
                onClick={() => void handleMarkRead(item)}
                className={`flex items-start gap-4 ${item.is_read ? "opacity-80" : "cursor-pointer"}`}
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${visual.bg}`}>
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!item.is_read && (
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#19633B]" />
                      )}
                      <h2 className="text-sm font-bold text-[#111815]">{item.title}</h2>
                    </div>
                    <Badge tone="neutral">{visual.label}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-[#4A5852]">{item.message}</p>
                  <p className="mt-2 text-xs text-[#64746D]">
                    {formatDateTime(item.created_at)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
