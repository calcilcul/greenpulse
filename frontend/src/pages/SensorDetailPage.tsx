import { ArrowLeft, Sprout } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingSkeleton } from "../components/common/LoadingSkeleton";
import { SensorAreaChart, type ChartPoint } from "../components/common/SensorAreaChart";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useActivePlant } from "../hooks/useActivePlant";
import { readingsService } from "../services/readings.service";
import type { ReadingResponse } from "../types/api";
import { formatDateTime } from "../utils/format";

type MetricKey = "soil-moisture" | "temperature" | "humidity" | "vpd";

const METRIC_META: Record<
  MetricKey,
  {
    title: string;
    label: string;
    unit: string;
    color: string;
    extract: (r: ReadingResponse) => number;
    domain: [number | "auto", number | "auto"];
  }
> = {
  "soil-moisture": {
    title: "Soil Moisture",
    label: "Soil Moisture (%)",
    unit: "%",
    color: "#156239",
    extract: (r) => r.input.soil_moisture_pct,
    domain: [0, 100],
  },
  temperature: {
    title: "Temperature",
    label: "Temperature (°C)",
    unit: "°C",
    color: "#1F834C",
    extract: (r) => r.input.temperature_c,
    domain: ["auto", "auto"],
  },
  humidity: {
    title: "Air Humidity",
    label: "Air Humidity (%)",
    unit: "%",
    color: "#0F5132",
    extract: (r) => r.input.air_humidity_pct,
    domain: [0, 100],
  },
  vpd: {
    title: "VPD (Evaporation)",
    label: "VPD (kPa)",
    unit: "kPa",
    color: "#198754",
    extract: (r) => r.agronomic.vpd_kpa,
    domain: [0, "auto"],
  },
};

export function SensorDetailPage() {
  const { metric } = useParams<{ metric: string }>();
  const navigate = useNavigate();
  const { activePlant } = useActivePlant();

  const activeMetric: MetricKey =
    metric && metric in METRIC_META ? (metric as MetricKey) : "soil-moisture";
  const cfg = METRIC_META[activeMetric];

  const [items, setItems] = useState<ReadingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activePlant) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    readingsService
      .history(activePlant.id, { limit: 100 })
      .then((res) => {
        if (alive) setItems(res.items);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : "Failed to load sensor history.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activePlant]);

  const chartData = useMemo<ChartPoint[]>(() => {
    return [...items].reverse().map((r) => ({
      label: new Date(r.created_at).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      fullTime: formatDateTime(r.created_at),
      value: cfg.extract(r),
      source: r.source,
    }));
  }, [items, cfg]);

  const tableRows = useMemo(() => {
    return items.map((r, idx) => {
      const current = cfg.extract(r);
      const prev = idx < items.length - 1 ? cfg.extract(items[idx + 1]) : null;
      const delta = prev !== null ? current - prev : null;
      return { reading: r, current, delta };
    });
  }, [items, cfg]);

  if (!activePlant) {
    return (
      <EmptyState
        icon={<Sprout className="h-7 w-7" />}
        title="No active plant selected"
        description="Pick a plant to view detailed sensor area charts."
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
            {cfg.title}
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Trend chart and reading-by-reading delta log for{" "}
            <strong className="text-[#111815]">{activePlant.name}</strong>.
          </p>
        </div>

        <Link to="/monitoring">
          <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Monitoring
          </Button>
        </Link>
      </div>

      {/* Metric switcher pills */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(METRIC_META) as MetricKey[]).map((key) => {
          const isCurrent = key === activeMetric;
          return (
            <button
              key={key}
              type="button"
              onClick={() => navigate(`/monitoring/${key}`)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                isCurrent
                  ? "gp-btn-gradient text-white"
                  : "gp-tile-soft text-[#4A5852] hover:bg-[#E7F3EC] hover:text-[#125230]"
              }`}
            >
              {METRIC_META[key].title}
            </button>
          );
        })}
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <div className="space-y-5">
          <LoadingSkeleton className="h-[320px] rounded-3xl" />
          <LoadingSkeleton className="h-[240px] rounded-3xl" />
        </div>
      ) : (
        <>
          <Card padding="lg">
            <h2 className="mb-4 text-sm font-semibold text-[#156239]">{cfg.title} Chart</h2>
            <SensorAreaChart
              data={chartData}
              unit={cfg.unit}
              color={cfg.color}
              domain={cfg.domain}
              height={300}
              referenceValue={
                activeMetric === "soil-moisture" ? activePlant.min_soil_moisture : null
              }
              referenceLabel={
                activeMetric === "soil-moisture"
                  ? `Guardrail ${activePlant.min_soil_moisture}%`
                  : undefined
              }
            />
          </Card>

          {/* Dark emerald rounded table (Figma Images 5-8 signature) */}
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-gradient-to-r from-[#0C3B22] via-[#134E2E] to-[#1A6B40] text-white">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Time</th>
                    <th className="px-6 py-4 font-semibold">{cfg.label}</th>
                    <th className="px-6 py-4 font-semibold">Change</th>
                    <th className="px-6 py-4 font-semibold">Source &amp; Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EF]">
                  {tableRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-10 text-center text-[#64746D]">
                        No readings recorded for {activePlant.name} yet.
                      </td>
                    </tr>
                  ) : (
                    tableRows.map(({ reading, current, delta }) => (
                      <tr key={reading.id} className="hover:bg-[#F6FAF8] transition-colors">
                        <td className="px-6 py-3.5 text-[#4A5852] whitespace-nowrap">
                          {formatDateTime(reading.created_at)}
                        </td>
                        <td className="px-6 py-3.5 font-semibold tabular-nums text-[#111815]">
                          {current.toFixed(activeMetric === "vpd" ? 2 : 1)}
                          {cfg.unit === "kPa" ? " kPa" : cfg.unit}
                        </td>
                        <td className="px-6 py-3.5 font-medium tabular-nums">
                          {delta === null ? (
                            <span className="text-[#64746D]">—</span>
                          ) : Math.abs(delta) < 0.05 ? (
                            <span className="text-[#64746D]">0.0</span>
                          ) : (
                            <span className={delta > 0 ? "text-[#156239]" : "text-[#B02A37]"}>
                              {delta > 0 ? "+" : ""}
                              {delta.toFixed(activeMetric === "vpd" ? 2 : 1)}
                              {cfg.unit === "kPa" ? " kPa" : cfg.unit}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">{reading.source.replace("_", " ")}</Badge>
                            <Badge tone={reading.prediction.need_water ? "warning" : "healthy"}>
                              {reading.prediction.status_label}
                            </Badge>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
