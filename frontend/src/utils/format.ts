import type { VpdStatus } from "../types/api";

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatConfidence(prob: number | null | undefined): string {
  if (prob === null || prob === undefined || !Number.isFinite(prob)) return "—";
  return `${(prob * 100).toFixed(1)}%`;
}

export function computeVpdFromInputs(tempC: number, humidityPct: number): { kpa: number; status: VpdStatus } {
  const rh = Math.max(0, Math.min(100, humidityPct));
  const svp = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const vpd = Math.max(0, svp * (1 - rh / 100));
  const status: VpdStatus = vpd < 0.4 ? "Low" : vpd <= 1.2 ? "Optimal" : "High";
  return { kpa: Number(vpd.toFixed(2)), status };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
