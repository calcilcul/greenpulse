import {
  Flame,
  Info,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useActivePlant } from "../hooks/useActivePlant";
import { readingsService } from "../services/readings.service";
import type { PredictionResponse } from "../types/api";
import { formatConfidence } from "../utils/format";

const SCENARIOS = [
  { label: "Critical Dry", moisture: 20, temp: 33, humidity: 38 },
  { label: "Borderline ML", moisture: 48, temp: 27, humidity: 58 },
  { label: "Well Hydrated", moisture: 82, temp: 23, humidity: 68 },
];

export function ControlPage() {
  const { plants, activePlant, refreshPlants, refreshNotifications } = useActivePlant();

  const [selectedPlantId, setSelectedPlantId] = useState<string>(
    activePlant ? String(activePlant.id) : ""
  );
  const [moisturePct, setMoisturePct] = useState(46);
  const [temperatureC, setTemperatureC] = useState(28);
  const [humidityPct, setHumidityPct] = useState(58);

  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resolvedPlantId = selectedPlantId
    ? Number(selectedPlantId)
    : activePlant?.id ?? null;

  const handleSimulate = async () => {
    setError(null);
    setSavedNotice(null);
    setSimulating(true);
    try {
      const res = await readingsService.predict({
        soil_moisture_pct: moisturePct,
        temperature_c: temperatureC,
        air_humidity_pct: humidityPct,
        plant_id: resolvedPlantId,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation request failed.");
    } finally {
      setSimulating(false);
    }
  };

  const handleSaveToHistory = async () => {
    if (!resolvedPlantId) {
      setError("Please select a target plant before saving to history.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const saved = await readingsService.createForPlant(resolvedPlantId, {
        soil_moisture_pct: moisturePct,
        temperature_c: temperatureC,
        air_humidity_pct: humidityPct,
        source: "simulator",
      });
      setSavedNotice(`Saved reading #${saved.id} to History (source: simulator).`);
      await Promise.all([refreshPlants(), refreshNotifications()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save reading to history.");
    } finally {
      setSaving(false);
    }
  };

  const maxImpact = result
    ? Math.max(0.5, ...result.feature_contributions.map((c) => Math.abs(c.impact)))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Control — AI Simulation Mode
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Test how calibration, Decision Sensitivity, VPD, and guardrails interact in real time.
          </p>
        </div>

        <Link to="/settings">
          <Button variant="outline" size="sm">
            Adjust Calibration &amp; Sensitivity
          </Button>
        </Link>
      </div>

      {/* Info notice */}
      <div className="flex items-start gap-3 rounded-3xl bg-gradient-to-br from-[#ECF6F9] to-[#DCEEF3] px-5 py-3.5 text-sm text-[#0C5460] shadow-[0_12px_28px_-12px_rgba(12,84,96,0.25),inset_0_1px_0_rgba(255,255,255,0.9)]">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0C5460] to-[#138496] text-white shadow-[0_6px_14px_-6px_rgba(12,84,96,0.5)]">
          <Info className="h-4 w-4" />
        </span>
        <p className="pt-0.5 leading-snug">
          <strong>Simulation Mode:</strong> predictions call{" "}
          <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-xs shadow-sm">
            POST /api/v1/predict
          </code>{" "}
          and are <strong>not saved to History</strong> until you explicitly click{" "}
          <strong>Save</strong>.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {savedNotice && (
        <div className="flex items-center justify-between gap-3 rounded-3xl bg-gradient-to-br from-[#EAF8F0] to-[#D6F1E2] px-5 py-3.5 text-sm font-medium text-[#0D4F30] shadow-[0_12px_28px_-12px_rgba(21,98,57,0.28),inset_0_1px_0_rgba(255,255,255,0.9)]">
          <span>{savedNotice}</span>
          <Link to="/history" className="underline text-xs font-semibold">
            Open History →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Sensor Controls */}
        <Card padding="lg" className="space-y-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111815]">Simulated Sensor Inputs</h2>
            <Badge tone="info">Manual Sim</Badge>
          </div>

          {plants.length > 0 && (
            <div className="space-y-1.5">
              <label htmlFor="sim-plant" className="block text-xs font-semibold text-[#4A5852]">
                Target plant (for guardrail check)
              </label>
              <select
                id="sim-plant"
                value={resolvedPlantId ?? ""}
                onChange={(e) => setSelectedPlantId(e.target.value)}
                className="w-full rounded-xl border border-[#D8E0DC] bg-white px-3.5 py-2.5 text-sm text-[#111815] focus:border-[#19633B] focus:outline-none"
              >
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (min guardrail {p.min_soil_moisture}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Scenario chips */}
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setMoisturePct(s.moisture);
                  setTemperatureC(s.temp);
                  setHumidityPct(s.humidity);
                }}
                className="inline-flex items-center gap-1 rounded-full gp-tile-soft px-3 py-1.5 text-xs font-semibold text-[#134E2E] hover:bg-[#D8EEE2] cursor-pointer"
              >
                <Sparkles className="h-3 w-3" /> {s.label}
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="space-y-4">
            <div className="rounded-2xl gp-tile-soft p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-[#111815]">Soil Moisture</span>
                <span className="font-bold tabular-nums text-[#156239]">{moisturePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={moisturePct}
                onChange={(e) => setMoisturePct(Number(e.target.value))}
                className="w-full accent-[#156239] cursor-pointer"
              />
            </div>

            <div className="rounded-2xl gp-tile-soft p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-[#111815]">Temperature</span>
                <span className="font-bold tabular-nums text-[#156239]">{temperatureC}°C</span>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                step={0.5}
                value={temperatureC}
                onChange={(e) => setTemperatureC(Number(e.target.value))}
                className="w-full accent-[#156239] cursor-pointer"
              />
            </div>

            <div className="rounded-2xl gp-tile-soft p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-[#111815]">Air Humidity</span>
                <span className="font-bold tabular-nums text-[#156239]">{humidityPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={humidityPct}
                onChange={(e) => setHumidityPct(Number(e.target.value))}
                className="w-full accent-[#156239] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <Button
              fullWidth
              size="lg"
              isLoading={simulating}
              onClick={() => void handleSimulate()}
              leftIcon={<Flame className="h-4 w-4" />}
            >
              Run Simulation
            </Button>
            <Button
              variant="outline"
              size="lg"
              isLoading={saving}
              disabled={!resolvedPlantId}
              onClick={() => void handleSaveToHistory()}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save
            </Button>
          </div>
        </Card>

        {/* Right: Transparent Hybrid AI Output Breakdown */}
        <Card padding="lg" className="lg:col-span-7">
          <h2 className="text-base font-bold text-[#111815]">Hybrid AI Decision Output</h2>

          {!result ? (
            <div className="mt-6 flex min-h-[340px] flex-col items-center justify-center rounded-3xl gp-tile-soft p-8 text-center">
              <Flame className="h-10 w-10 text-[#156239]" />
              <p className="mt-3 text-base font-semibold text-[#111815]">
                Ready to simulate
              </p>
              <p className="mt-1 max-w-sm text-sm text-[#4A5852]">
                Adjust the sliders on the left and click <strong>Run Simulation</strong> to inspect
                the calibrated raw value, ML probability, VPD stress, and feature attribution.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Figma-inspired giant pill toggle */}
              <div className="flex rounded-full gp-gradient-emerald p-1.5 text-sm font-bold shadow-[inset_0_2px_6px_rgba(0,0,0,0.22),0_12px_24px_-12px_rgba(12,59,34,0.5)]">
                <div
                  className={`flex-1 rounded-full py-3 text-center transition ${
                    result.prediction.need_water
                      ? "bg-white text-[#0C3B22] shadow-md"
                      : "text-white/70"
                  }`}
                >
                  NEEDS WATER
                </div>
                <div
                  className={`flex-1 rounded-full py-3 text-center transition ${
                    !result.prediction.need_water
                      ? "bg-white text-[#0C3B22] shadow-md"
                      : "text-white/70"
                  }`}
                >
                  HEALTHY
                </div>
              </div>

              {/* Probability vs Threshold Meter */}
              <div className="rounded-2xl gp-tile-soft p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                  <span className="text-[#4A5852]">
                    ML Watering Probability vs Sensitivity Threshold
                  </span>
                  <span className="font-bold tabular-nums text-[#111815]">
                    {formatConfidence(result.prediction.ml_probability)} / threshold{" "}
                    {Math.round(result.prediction.decision_threshold * 100)}%
                  </span>
                </div>
                <div className="relative h-4 w-full rounded-full bg-[#DCE6E0]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      result.prediction.ml_probability >= result.prediction.decision_threshold
                        ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B]"
                        : "gp-gradient-emerald"
                    }`}
                    style={{ width: `${Math.round(result.prediction.ml_probability * 100)}%` }}
                  />
                  <div
                    title={`Decision Sensitivity threshold: ${Math.round(result.prediction.decision_threshold * 100)}%`}
                    className="absolute -top-1 bottom-[-4px] w-0.5 bg-[#0C3B22]"
                    style={{ left: `${Math.round(result.prediction.decision_threshold * 100)}%` }}
                  />
                </div>
                <p className="text-xs text-[#64746D]">
                  Calibrated raw sensor input:{" "}
                  <strong className="font-mono text-[#111815]">
                    {result.input.soil_moisture_raw}
                  </strong>{" "}
                  (from {result.input.soil_moisture_pct}% UI value)
                </p>
              </div>

              {/* Guardrail + VPD Split */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl gp-tile-soft p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#64746D]">
                      Guardrail Check
                    </span>
                    {result.prediction.guardrail_triggered ? (
                      <ShieldAlert className="h-5 w-5 text-[#B02A37]" />
                    ) : (
                      <ShieldCheck className="h-5 w-5 text-[#156239]" />
                    )}
                  </div>
                  <p className="mt-2 text-sm font-bold text-[#111815]">
                    {result.prediction.guardrail_triggered
                      ? "Triggered (Emergency Override)"
                      : "Passed (ML Decides)"}
                  </p>
                  <p className="mt-1 text-xs text-[#4A5852]">
                    Decision source:{" "}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">
                      {result.prediction.decision_source}
                    </code>
                  </p>
                </div>

                <div className="rounded-2xl gp-tile-soft p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#64746D]">
                      Agronomic VPD
                    </span>
                    <Badge
                      tone={
                        result.agronomic.vpd_status === "Optimal"
                          ? "healthy"
                          : result.agronomic.vpd_status === "High"
                          ? "warning"
                          : "info"
                      }
                    >
                      {result.agronomic.vpd_status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm font-bold tabular-nums text-[#111815]">
                    {result.agronomic.vpd_kpa.toFixed(2)} kPa
                  </p>
                  <p className="mt-1 text-xs text-[#4A5852]">{result.agronomic.vpd_guidance}</p>
                </div>
              </div>

              {/* Feature Contributions */}
              <div className="rounded-2xl gp-tile-soft p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#156239]">
                  Log-Odds Feature Contributions
                </h3>
                {result.feature_contributions.map((fc) => {
                  const pctWidth = Math.min(100, (Math.abs(fc.impact) / maxImpact) * 100);
                  const increases = fc.direction === "increases_need";
                  return (
                    <div key={fc.feature} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#111815]">{fc.feature}</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            increases ? "text-[#B45309]" : "text-[#156239]"
                          }`}
                        >
                          {fc.impact >= 0 ? "+" : ""}
                          {fc.impact.toFixed(3)} ({increases ? "needs water" : "healthy"})
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#DCE6E0]">
                        <div
                          className={`h-full rounded-full ${
                            increases
                              ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B]"
                              : "gp-gradient-emerald"
                          }`}
                          style={{ width: `${Math.max(4, pctWidth)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
