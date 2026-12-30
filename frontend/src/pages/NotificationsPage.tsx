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
import { Badge, type BadgeTone } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useActivePlant } from "../hooks/useActivePlant";
import { notificationsService } from "../services/notifications.service";
import type { NotificationItem } from "../types/api";
import { formatDateTime } from "../utils/format";

function getNotifVisual(type: string): {
  icon: typeof Bell;
  orb: string;
  bar: string;
  tone: BadgeTone;
  label: string;
} {
  switch (type) {
    case "guardrail_alert":
      return {
        icon: ShieldAlert,
        orb: "bg-gradient-to-br from-[#C92A38] to-[#E34D5B] text-white shadow-[0_10px_20px_-8px_rgba(176,42,55,0.6)]",
        bar: "bg-gradient-to-b from-[#C92A38] to-[#E34D5B]",
        tone: "danger",
        label: "Guardrail",
      };
    case "watering_needed":
      return {
        icon: AlertTriangle,
        orb: "bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white shadow-[0_10px_20px_-8px_rgba(217,119,6,0.58)]",
        bar: "bg-gradient-to-b from-[#D97706] to-[#F59E0B]",
        tone: "warning",
        label: "Watering Alert",
      };
    case "watered_confirmed":
      return {
        icon: CheckCircle2,
        orb: "gp-gradient-emerald text-white shadow-[0_10px_20px_-8px_rgba(12,59,34,0.55)]",
        bar: "gp-gradient-emerald",
        tone: "healthy",
        label: "Watered",
      };
    case "iot_ingested":
      return {
        icon: Cpu,
        orb: "bg-gradient-to-br from-[#0C5460] to-[#138496] text-white shadow-[0_10px_20px_-8px_rgba(12,84,96,0.5)]",
        bar: "bg-gradient-to-b from-[#0C5460] to-[#138496]",
        tone: "info",
        label: "Wokwi IoT",
      };
    default:
      return {
        icon: Bell,
        orb: "bg-gradient-to-br from-[#5B6B64] to-[#798A82] text-white shadow-[0_10px_20px_-8px_rgba(74,88,82,0.42)]",
        bar: "bg-gradient-to-b from-[#156239] to-[#249457]",
        tone: "neutral",
        label: "Info",
      };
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
                className={`relative flex items-start gap-4 overflow-hidden pl-6 ${
                  item.is_read
                    ? "opacity-75"
                    : "cursor-pointer shadow-[0_16px_36px_-14px_rgba(12,59,34,0.2),0_4px_12px_-4px_rgba(12,59,34,0.08),inset_0_1px_0_rgba(255,255,255,0.95)]"
                }`}
              >
                {!item.is_read && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-3 left-0 top-3 w-1.5 rounded-r-full ${visual.bar}`}
                  />
                )}

                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${visual.orb}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[#111815]">{item.title}</h2>
                      {!item.is_read && (
                        <span className="rounded-full bg-[#EEF7F2] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#156239]">
                          New
                        </span>
                      )}
                    </div>
                    <Badge tone={visual.tone}>{visual.label}</Badge>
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
