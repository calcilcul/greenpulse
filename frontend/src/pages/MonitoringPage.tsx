import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Droplets,
  ShieldAlert,
  Sparkles,
  Sprout,
  Thermometer,
  Wind,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { MoistureDonutGauge } from "../components/common/MoistureDonutGauge";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useActivePlant } from "../hooks/useActivePlant";
import { readingsService } from "../services/readings.service";
import type { ReadingResponse } from "../types/api";
import {
  computeVpdFromInputs,
  formatConfidence,
  formatRelativeTime,
} from "../utils/format";

const QUICK_SAMPLES = [
  { label: "Dry Stress", moisture: 22, temp: 33, humidity: 40 },
  { label: "Optimal", moisture: 72, temp: 24, humidity: 65 },
  { label: "Hot & Humid", moisture: 44, temp: 34, humidity: 78 },
];

export function MonitoringPage() {
  const { activePlant, switchNonce, refreshPlants, refreshNotifications } = useActivePlant();

  const [moisturePct, setMoisturePct] = useState("48");
  const [temperatureC, setTemperatureC] = useState("27");
  const [humidityPct, setHumidityPct] = useState("60");
  const [submitting, setSubmitting] = useState(false);
  const [wateringLoading, setWateringLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<ReadingResponse | null>(null);

  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!activePlant) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
          Monitoring
        </h1>
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title="Select a plant first"
          description="Pick or add a plant to view live sensor monitoring and log AI-evaluated readings."
          action={
            <Link to="/plants">
              <Button>Go to Pick Plant</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const latest = activePlant.latest_reading;
  const vpd = latest ? computeVpdFromInputs(latest.temperature_c, latest.air_humidity_pct) : null;
  const isGuardrail = latest?.decision_source === "emergency_guardrail";

  const handleApplySample = (sample: (typeof QUICK_SAMPLES)[number]) => {
    setMoisturePct(String(sample.moisture));
    setTemperatureC(String(sample.temp));
    setHumidityPct(String(sample.humidity));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const saved = await readingsService.createForPlant(activePlant.id, {
        soil_moisture_pct: Number(moisturePct),
        temperature_c: Number(temperatureC),
        air_humidity_pct: Number(humidityPct),
        source: "manual",
      });
      setLastSaved(saved);
      await Promise.all([refreshPlants(), refreshNotifications()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save reading.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkWatered = async () => {
    if (!latest || latest.watered) return;
    setWateringLoading(true);
    setError(null);
    try {
      await readingsService.markWatered(latest.id);
      await Promise.all([refreshPlants(), refreshNotifications()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark reading as watered.");
    } finally {
      setWateringLoading(false);
    }
  };

  const mm = String(clock.getMinutes()).padStart(2, "0");
  const ss = String(clock.getSeconds()).padStart(2, "0");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            {activePlant.name}
            {activePlant.scientific_name && (
              <span className="ml-2 text-lg font-medium text-[#4A5852]">
                ({activePlant.scientific_name})
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Click any sensor card to inspect its area chart &amp; historical deltas.
          </p>
        </div>

        <Link to="/plants">
          <Button variant="outline" size="sm">
            Switch plant
          </Button>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Row 1: 3 Clickable KPI Cards (Figma Image 4 top row) */}
      <div
        key={`mon-row1-${activePlant.id}-${switchNonce}`}
        className="gp-plant-pop grid grid-cols-1 gap-5 md:grid-cols-3"
      >
        <Link
          to="/monitoring/temperature"
          className="group rounded-3xl gp-tile gp-tile-interactive p-6"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#111815]">Temperature</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#156239] group-hover:scale-105 transition-transform">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl gp-gradient-emerald text-white">
              <Thermometer className="h-5 w-5" />
            </span>
            <p className="text-3xl font-bold tabular-nums text-[#111815]">
              {latest ? `${latest.temperature_c.toFixed(1)}°C` : "—"}
            </p>
          </div>
          <p className="mt-3 text-xs font-medium text-[#156239]">
            View temperature chart →
          </p>
        </Link>

        <Link
          to="/monitoring/humidity"
          className="group rounded-3xl gp-tile gp-tile-interactive p-6"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#111815]">Air humidity</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#156239] group-hover:scale-105 transition-transform">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl gp-gradient-emerald text-white">
              <Wind className="h-5 w-5" />
            </span>
            <p className="text-3xl font-bold tabular-nums text-[#111815]">
              {latest ? `${latest.air_humidity_pct.toFixed(1)}%` : "—"}
            </p>
          </div>
          <p className="mt-3 text-xs font-medium text-[#156239]">
            View humidity chart →
          </p>
        </Link>

        <Link
          to="/monitoring/vpd"
          className="group rounded-3xl gp-tile gp-tile-interactive p-6"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#111815]">VPD (Evaporation)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#156239] group-hover:scale-105 transition-transform">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl gp-gradient-emerald text-white">
              <Sprout className="h-5 w-5" />
            </span>
            <p className="text-3xl font-bold tabular-nums text-[#111815]">
              {latest ? `${latest.vpd_kpa.toFixed(2)}` : "—"}
              {latest && <span className="ml-1 text-base font-medium text-[#64746D]">kPa</span>}
            </p>
          </div>
          <p className="mt-3 text-xs font-medium text-[#156239]">
            {vpd ? `${vpd.status} stress — View chart →` : "View VPD chart →"}
          </p>
        </Link>
      </div>

      {/* Row 2: Donut Gauge + Growth Status / Notes / Time Tracker */}
      <div
        key={`mon-row2-${activePlant.id}-${switchNonce}`}
        className="gp-plant-pop grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <Card padding="lg" className="lg:col-span-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111815]">Soil moisture now</h2>
            <Link
              to="/monitoring/soil-moisture"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#156239] hover:underline"
            >
              View chart <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <MoistureDonutGauge
            moisturePct={latest ? latest.soil_moisture_pct : null}
            humidityPct={latest ? latest.air_humidity_pct : null}
            minGuardrail={activePlant.min_soil_moisture}
            needsWater={Boolean(latest?.need_water)}
          />
        </Card>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <Card padding="lg" className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#111815]">Growth status indicator</h2>
              {latest && (
                <Badge tone={isGuardrail ? "danger" : "info"}>
                  {isGuardrail ? "Emergency Guardrail" : "ML Model"}
                </Badge>
              )}
            </div>

            {!latest ? (
              <p className="mt-4 text-sm text-[#4A5852]">
                Log your first sensor reading below to evaluate {activePlant.name}&apos;s watering
                need.
              </p>
            ) : latest.need_water ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2.5 text-[#8A4B08]">
                  {isGuardrail ? (
                    <ShieldAlert className="h-7 w-7 text-[#B02A37]" />
                  ) : (
                    <AlertTriangle className="h-7 w-7 text-[#D97706]" />
                  )}
                  <span className="text-2xl font-bold text-[#111815]">Needs Watering</span>
                </div>
                <p className="text-sm leading-relaxed text-[#4A5852]">
                  Soil moisture is{" "}
                  <strong className="text-[#111815]">{latest.soil_moisture_pct.toFixed(1)}%</strong>{" "}
                  with ML confidence{" "}
                  <strong className="text-[#111815]">
                    {formatConfidence(latest.ml_probability)}
                  </strong>
                  .{" "}
                  {isGuardrail
                    ? `Triggered safety guardrail below ${activePlant.min_soil_moisture}%.`
                    : "Based on calibrated sensor prediction."}
                </p>

                {latest.watered ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#DDF5E8] to-[#C2EBDA] px-4 py-2 text-xs font-semibold text-[#0D4F30] shadow-[0_8px_18px_-8px_rgba(21,98,57,0.4),inset_0_1px_0_rgba(255,255,255,0.85)]">
                    <CheckCircle2 className="h-4 w-4" /> Marked as watered
                  </div>
                ) : (
                  <Button
                    size="sm"
                    isLoading={wateringLoading}
                    onClick={() => void handleMarkWatered()}
                    leftIcon={<Droplets className="h-4 w-4" />}
                  >
                    Mark as watered
                  </Button>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2.5 text-[#156239]">
                  <CheckCircle2 className="h-7 w-7" />
                  <span className="text-2xl font-bold text-[#111815]">Healthy</span>
                </div>
                <p className="text-sm leading-relaxed text-[#4A5852]">
                  {activePlant.name} is well hydrated (ML watering probability:{" "}
                  <strong className="text-[#111815]">
                    {formatConfidence(latest.ml_probability)}
                  </strong>
                  ). No irrigation needed right now.
                </p>
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Card padding="md">
              <h3 className="text-sm font-semibold text-[#111815]">Plant notes</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#156239]">
                {activePlant.notes ||
                  activePlant.description ||
                  "Maintain consistent moderate moisture and avoid soggy soil."}
              </p>
            </Card>

            <div className="flex flex-col justify-between rounded-3xl gp-dark-tracker p-5 text-white shadow-[0_18px_36px_-14px_rgba(9,43,24,0.55)]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B7F0CF]">
                Time tracker
              </p>
              <p className="my-2 text-3xl font-bold tabular-nums tracking-tight">
                {mm} : {ss}
              </p>
              <p className="text-xs text-white/80">
                Last refresh • {latest ? formatRelativeTime(latest.created_at) : "Never"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Log Sensor Reading + Quick Sample Simulator */}
      <Card padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#111815]">Log Sensor Reading</h2>
            <p className="mt-0.5 text-sm text-[#4A5852]">
              Enter readings manually or click a Quick Sample Simulator preset to test the hybrid AI.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleApplySample(sample)}
                className="inline-flex items-center gap-1.5 rounded-full gp-tile-soft px-3.5 py-2 text-xs font-semibold text-[#134E2E] transition hover:bg-[#D8EEE2] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
          <Input
            label="Soil moisture (%)"
            type="number"
            min={0}
            max={100}
            step={0.1}
            required
            value={moisturePct}
            onChange={(e) => setMoisturePct(e.target.value)}
          />
          <Input
            label="Temperature (°C)"
            type="number"
            min={-10}
            max={60}
            step={0.1}
            required
            value={temperatureC}
            onChange={(e) => setTemperatureC(e.target.value)}
          />
          <Input
            label="Air humidity (%)"
            type="number"
            min={0}
            max={100}
            step={0.1}
            required
            value={humidityPct}
            onChange={(e) => setHumidityPct(e.target.value)}
          />
          <Button type="submit" size="lg" fullWidth isLoading={submitting}>
            Run AI &amp; Save
          </Button>
        </form>

        {lastSaved && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-br from-[#EAF8F0] to-[#D6F1E2] px-5 py-3.5 text-sm text-[#0D4F30] shadow-[0_12px_28px_-12px_rgba(21,98,57,0.28),inset_0_1px_0_rgba(255,255,255,0.9)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_6px_14px_-6px_rgba(12,59,34,0.5)]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <span>
                Saved reading #{lastSaved.id}:{" "}
                <strong>{lastSaved.prediction.status_label}</strong> (confidence{" "}
                {formatConfidence(lastSaved.prediction.ml_probability)}, VPD{" "}
                {lastSaved.agronomic.vpd_kpa} kPa — {lastSaved.agronomic.vpd_status})
              </span>
            </div>
            <Link to="/history" className="text-xs font-semibold underline">
              View in History →
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
