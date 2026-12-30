import { CheckCircle2, Download, Droplets, Sprout } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingSkeleton } from "../components/common/LoadingSkeleton";
import { SensorAreaChart, type ChartPoint } from "../components/common/SensorAreaChart";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useActivePlant } from "../hooks/useActivePlant";
import { readingsService } from "../services/readings.service";
import type { HistoryResponse, ReadingSource } from "../types/api";
import { formatConfidence, formatDateTime } from "../utils/format";

type TrendMetric = "soil_moisture_pct" | "temperature_c" | "air_humidity_pct" | "vpd_kpa";

const METRIC_OPTIONS: { key: TrendMetric; label: string; unit: string }[] = [
  { key: "soil_moisture_pct", label: "Soil Moisture", unit: "%" },
  { key: "temperature_c", label: "Temperature", unit: "°C" },
  { key: "air_humidity_pct", label: "Air Humidity", unit: "%" },
  { key: "vpd_kpa", label: "VPD", unit: "kPa" },
];

const SOURCE_FILTERS: { label: string; value: ReadingSource | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Manual", value: "manual" },
  { label: "Simulator", value: "simulator" },
  { label: "Wokwi IoT", value: "wokwi_iot" },
];

export function HistoryPage() {
  const { activePlant, refreshPlants, refreshNotifications } = useActivePlant();

  const [sourceFilter, setSourceFilter] = useState<ReadingSource | "all">("all");
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("soil_moisture_pct");
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [markingId, setMarkingId] = useState<number | null>(null);

  const loadHistory = useCallback(async () => {
    if (!activePlant) {
      setHistory(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await readingsService.history(activePlant.id, {
        limit: 100,
        source: sourceFilter === "all" ? undefined : sourceFilter,
      });
      setHistory(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
    }
  }, [activePlant, sourceFilter]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleExportCsv = async () => {
    if (!activePlant) return;
    setExporting(true);
    try {
      await readingsService.exportCsv(activePlant.id, activePlant.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV export failed.");
    } finally {
      setExporting(false);
    }
  };

  const handleMarkWatered = async (readingId: number) => {
    setMarkingId(readingId);
    try {
      await readingsService.markWatered(readingId);
      await Promise.all([loadHistory(), refreshPlants(), refreshNotifications()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark watered.");
    } finally {
      setMarkingId(null);
    }
  };

  const metricCfg = METRIC_OPTIONS.find((m) => m.key === trendMetric)!;

  const chartData = useMemo<ChartPoint[]>(() => {
    if (!history) return [];
    return [...history.items].reverse().map((r) => {
      const val =
        trendMetric === "vpd_kpa"
          ? r.agronomic.vpd_kpa
          : r.input[trendMetric];
      return {
        label: new Date(r.created_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        fullTime: formatDateTime(r.created_at),
        value: val,
      };
    });
  }, [history, trendMetric]);

  if (!activePlant) {
    return (
      <EmptyState
        icon={<Sprout className="h-7 w-7" />}
        title="No active plant selected"
        description="Pick a plant to inspect its historical sensor logs and export CSV reports."
        action={
          <Link to="/plants">
            <Button>Pick a plant</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            History
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Sensor readings &amp; AI predictions for{" "}
            <strong className="text-[#111815]">{activePlant.name}</strong>.
          </p>
        </div>

        <Button
          variant="outline"
          isLoading={exporting}
          disabled={!history || history.items.length === 0}
          onClick={() => void handleExportCsv()}
          leftIcon={<Download className="h-4 w-4" />}
        >
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {SOURCE_FILTERS.map((sf) => (
            <button
              key={sf.value}
              type="button"
              onClick={() => setSourceFilter(sf.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                sourceFilter === sf.value
                  ? "gp-btn-gradient text-white"
                  : "gp-tile-soft text-[#4A5852] hover:bg-[#E7F3EC] hover:text-[#125230]"
              }`}
            >
              {sf.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {METRIC_OPTIONS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setTrendMetric(m.key)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                trendMetric === m.key
                  ? "bg-[#D8EEE2] text-[#0C3B22] font-semibold"
                  : "text-[#64746D] hover:bg-[#EEF2F0]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void loadHistory()} />}

      {loading ? (
        <div className="space-y-5">
          <LoadingSkeleton className="h-[280px] rounded-3xl" />
          <LoadingSkeleton className="h-[260px] rounded-3xl" />
        </div>
      ) : (
        <>
          <Card padding="lg">
            <h2 className="mb-3 text-sm font-semibold text-[#156239]">
              {metricCfg.label} Trend — {history?.plant_name}
            </h2>
            <SensorAreaChart
              data={chartData}
              unit={metricCfg.unit}
              height={260}
              referenceValue={
                trendMetric === "soil_moisture_pct" ? activePlant.min_soil_moisture : null
              }
              referenceLabel={
                trendMetric === "soil_moisture_pct"
                  ? `Guardrail ${activePlant.min_soil_moisture}%`
                  : undefined
              }
            />
          </Card>

          {/* Dark emerald rounded table (Figma Images 10-11 signature) */}
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-gradient-to-r from-[#0C3B22] via-[#134E2E] to-[#1A6B40] text-white">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Time</th>
                    <th className="px-4 py-4 font-semibold">Source</th>
                    <th className="px-4 py-4 font-semibold">Moisture</th>
                    <th className="px-4 py-4 font-semibold">Temp</th>
                    <th className="px-4 py-4 font-semibold">Humidity</th>
                    <th className="px-4 py-4 font-semibold">VPD</th>
                    <th className="px-4 py-4 font-semibold">Confidence</th>
                    <th className="px-4 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EF]">
                  {!history || history.items.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center text-[#64746D]">
                        No readings match this filter yet.
                      </td>
                    </tr>
                  ) : (
                    history.items.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F6FAF8] transition-colors">
                        <td className="px-5 py-3.5 text-xs text-[#4A5852] whitespace-nowrap">
                          {formatDateTime(r.created_at)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={r.source === "wokwi_iot" ? "info" : "neutral"}>
                            {r.source.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 font-semibold tabular-nums text-[#111815]">
                          {r.input.soil_moisture_pct.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-[#4A5852]">
                          {r.input.temperature_c.toFixed(1)}°C
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-[#4A5852]">
                          {r.input.air_humidity_pct.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-[#4A5852]">
                          {r.agronomic.vpd_kpa.toFixed(2)} kPa
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-[#111815]">
                          {formatConfidence(r.prediction.ml_probability)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            tone={
                              r.prediction.guardrail_triggered
                                ? "danger"
                                : r.prediction.need_water
                                ? "warning"
                                : "healthy"
                            }
                          >
                            {r.prediction.status_label}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          {r.watered ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#156239]">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Watered
                            </span>
                          ) : r.prediction.need_water ? (
                            <button
                              type="button"
                              disabled={markingId === r.id}
                              onClick={() => void handleMarkWatered(r.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#EEF7F2] px-3 py-1 text-xs font-semibold text-[#134E2E] hover:bg-[#D8EEE2] cursor-pointer"
                            >
                              <Droplets className="h-3 w-3" />
                              {markingId === r.id ? "..." : "Mark watered"}
                            </button>
                          ) : (
                            <span className="text-xs text-[#9AA9A1]">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Summary Panel (fixes semester 3 missing plant name bug!) */}
          {history && (
            <Card padding="lg">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#111815]">Summary Panel</h2>
                <Badge tone="healthy">Plant: {history.plant_name}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Total Readings</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#111815]">
                    {history.summary.total_readings}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Needs Watering</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#B45309]">
                    {history.summary.needs_watering_count}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Watered Count</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#156239]">
                    {history.summary.watered_count}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Avg Moisture</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-[#111815]">
                    {history.summary.avg_soil_moisture_pct !== null
                      ? `${history.summary.avg_soil_moisture_pct.toFixed(1)}%`
                      : "—"}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Latest Status</p>
                  <p className="mt-1.5 text-sm font-bold text-[#111815]">
                    {history.summary.latest_status || "—"}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
