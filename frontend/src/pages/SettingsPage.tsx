import {
  Check,
  Copy,
  Cpu,
  KeyRound,
  RotateCcw,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingSkeleton } from "../components/common/LoadingSkeleton";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { useActivePlant } from "../hooks/useActivePlant";
import { healthService } from "../services/health.service";
import { plantsService } from "../services/plants.service";
import { settingsService } from "../services/settings.service";
import type {
  DeviceKeyResponse,
  HealthResponse,
  Plant,
  SensitivityPreset,
  SettingsWithPreviewResponse,
} from "../types/api";
import { formatConfidence } from "../utils/format";

type SettingsTab = "calibration" | "iot" | "model";

const SENSITIVITY_OPTIONS: {
  key: SensitivityPreset;
  title: string;
  threshold: string;
  desc: string;
}[] = [
  {
    key: "conservative",
    title: "Conservative",
    threshold: "35%",
    desc: "Recommends watering earlier so sensitive indoor plants rarely dry out.",
  },
  {
    key: "balanced",
    title: "Balanced",
    threshold: "50%",
    desc: "Standard probability cutoff balancing water savings and plant safety.",
  },
  {
    key: "aggressive",
    title: "Aggressive",
    threshold: "65%",
    desc: "Waits for stronger ML confidence before alerting — ideal for drought-tolerant pots.",
  },
];

export function SettingsPage() {
  const { plants, refreshPlants } = useActivePlant();
  const [tab, setTab] = useState<SettingsTab>("calibration");

  const [data, setData] = useState<SettingsWithPreviewResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [dryVal, setDryVal] = useState("320");
  const [wetVal, setWetVal] = useState("980");
  const [sensitivity, setSensitivity] = useState<SensitivityPreset>("balanced");
  const [defaultThreshold, setDefaultThreshold] = useState("30");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [keyPlant, setKeyPlant] = useState<Plant | null>(null);
  const [generatedKey, setGeneratedKey] = useState<DeviceKeyResponse | null>(null);
  const [keyLoading, setKeyLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const applyResponse = (res: SettingsWithPreviewResponse) => {
    setData(res);
    setDryVal(String(res.settings.dry_soil_value));
    setWetVal(String(res.settings.wet_soil_value));
    setSensitivity(res.settings.decision_sensitivity);
    setDefaultThreshold(String(res.settings.default_moisture_threshold));
  };

  useEffect(() => {
    let alive = true;
    Promise.all([settingsService.get(), healthService.check()])
      .then(([s, h]) => {
        if (!alive) return;
        applyResponse(s);
        setHealth(h);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : "Failed to load settings.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleSave = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    setSavedMsg(null);
    if (Number(dryVal) === Number(wetVal)) {
      setError("Dry Soil Value and Wet Soil Value must not be equal.");
      return;
    }
    setSaving(true);
    try {
      const updated = await settingsService.update({
        dry_soil_value: Number(dryVal),
        wet_soil_value: Number(wetVal),
        decision_sensitivity: sensitivity,
        default_moisture_threshold: Number(defaultThreshold),
      });
      applyResponse(updated);
      setSavedMsg("Settings saved and immediately active for AI inference.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setSavedMsg(null);
    setResetting(true);
    try {
      const reset = await settingsService.reset();
      applyResponse(reset);
      setSavedMsg("Settings reset to audited ML metadata defaults.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset settings.");
    } finally {
      setResetting(false);
    }
  };

  const handleGenerateKey = async (plant: Plant) => {
    setKeyPlant(plant);
    setGeneratedKey(null);
    setCopied(false);
    setKeyLoading(true);
    try {
      const res = await plantsService.generateDeviceKey(plant.id);
      setGeneratedKey(res);
      await refreshPlants();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate key.");
      setKeyPlant(null);
    } finally {
      setKeyLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedKey) return;
    await navigator.clipboard.writeText(generatedKey.device_api_key);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton className="h-10 w-44" />
        <LoadingSkeleton className="h-[460px] rounded-3xl" />
      </div>
    );
  }

  const tabs: { key: SettingsTab; label: string; icon: typeof SlidersHorizontal }[] = [
    { key: "calibration", label: "Calibration & AI", icon: SlidersHorizontal },
    { key: "iot", label: "IoT Device Keys", icon: KeyRound },
    { key: "model", label: "Model & System Info", icon: Cpu },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Configure sensor calibration, AI sensitivity, and ESP32 Wokwi device keys.
          </p>
        </div>

        {tab === "calibration" && (
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              isLoading={resetting}
              onClick={() => void handleReset()}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              Reset defaults
            </Button>
            <Button
              isLoading={saving}
              onClick={() => void handleSave()}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save changes
            </Button>
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {savedMsg && (
        <div className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-[#EAF8F0] to-[#D6F1E2] px-5 py-3.5 text-sm font-medium text-[#0D4F30] shadow-[0_12px_28px_-12px_rgba(21,98,57,0.28),inset_0_1px_0_rgba(255,255,255,0.9)]">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_6px_14px_-6px_rgba(12,59,34,0.5)]">
            <Check className="h-4 w-4" />
          </span>
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Figma Image 12 Vertical Pill Tabs Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card padding="sm" className="h-fit lg:col-span-3">
          <nav className="space-y-1.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? "gp-gradient-emerald text-white shadow-[0_8px_18px_-6px_rgba(12,59,34,0.45)]"
                      : "text-[#4A5852] hover:bg-[#F3F8F5] hover:text-[#125230]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </Card>

        <div className="space-y-6 lg:col-span-9">
          {tab === "calibration" && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <form onSubmit={handleSave} className="space-y-6 xl:col-span-7">
                <Card padding="lg" className="space-y-5">
                  <h2 className="text-base font-bold text-[#111815]">Decision Sensitivity</h2>
                  <div className="space-y-3">
                    {SENSITIVITY_OPTIONS.map((opt) => {
                      const selected = sensitivity === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setSensitivity(opt.key)}
                          className={`w-full rounded-2xl p-4 text-left transition cursor-pointer ${
                            selected
                              ? "bg-gradient-to-r from-[#E6F4EC] to-[#F5FBF8] shadow-[0_8px_18px_-10px_rgba(12,59,34,0.3)] ring-2 ring-[#156239]"
                              : "gp-tile-soft hover:bg-[#EBF4EF]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#111815]">{opt.title}</span>
                            <Badge tone={selected ? "healthy" : "neutral"}>
                              Threshold {opt.threshold}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#4A5852]">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </Card>

                <Card padding="lg" className="space-y-4">
                  <h2 className="text-base font-bold text-[#111815]">Sensor Calibration</h2>
                  <p className="text-xs text-[#64746D]">
                    Maps UI percentage (0–100%) to your capacitive sensor&apos;s raw scale. Audited
                    Mendeley defaults: Dry = 320, Wet = 980.
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Dry soil value (0%)"
                      type="number"
                      step={1}
                      value={dryVal}
                      onChange={(e) => setDryVal(e.target.value)}
                    />
                    <Input
                      label="Wet soil value (100%)"
                      type="number"
                      step={1}
                      value={wetVal}
                      onChange={(e) => setWetVal(e.target.value)}
                    />
                  </div>
                  <Input
                    label="Default new plant guardrail (%)"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={defaultThreshold}
                    onChange={(e) => setDefaultThreshold(e.target.value)}
                  />
                </Card>
              </form>

              {/* Live Preview Panel */}
              <div className="space-y-5 xl:col-span-5">
                <Card padding="lg" className="space-y-4">
                  <h2 className="text-base font-bold text-[#111815]">Live Calibration Preview</h2>
                  <div className="space-y-2">
                    {data?.calibration_preview.map((pt) => (
                      <div
                        key={pt.moisture_pct}
                        className="flex items-center justify-between rounded-2xl gp-tile-soft px-4 py-3 text-sm"
                      >
                        <span className="font-medium text-[#4A5852]">
                          {pt.moisture_pct}% Moisture
                        </span>
                        <code className="font-mono font-bold text-[#134E2E]">
                          raw {pt.mapped_raw}
                        </code>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card padding="lg" className="space-y-3">
                  <h2 className="text-base font-bold text-[#111815]">Latest Reading Re-Check</h2>
                  {data?.latest_reading_preview ? (
                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[#64746D]">Plant</span>
                        <span className="font-semibold text-[#111815]">
                          {data.latest_reading_preview.plant_name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64746D]">Soil moisture</span>
                        <span className="font-semibold tabular-nums text-[#111815]">
                          {data.latest_reading_preview.soil_moisture_pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64746D]">ML probability</span>
                        <span className="font-semibold tabular-nums text-[#111815]">
                          {formatConfidence(data.latest_reading_preview.ml_probability)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64746D]">Active threshold</span>
                        <span className="font-semibold tabular-nums text-[#156239]">
                          {Math.round(data.latest_reading_preview.decision_threshold * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-[#64746D]">Evaluated status</span>
                        <Badge
                          tone={data.latest_reading_preview.need_water ? "warning" : "healthy"}
                        >
                          {data.latest_reading_preview.status_label}
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#64746D]">
                      Log a reading in Monitoring to preview how your calibration affects decisions.
                    </p>
                  )}
                </Card>
              </div>
            </div>
          )}

          {tab === "iot" && (
            <Card padding="lg" className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#111815]">
                  Per-Plant IoT Device Keys (Wokwi ESP32)
                </h2>
                <p className="mt-1 text-sm text-[#4A5852]">
                  Each plant has its own hashed <code className="font-mono text-xs">X-Device-Key</code>{" "}
                  for authenticating POST requests to{" "}
                  <code className="font-mono text-xs">/api/v1/iot/ingest</code>.
                </p>
              </div>

              {plants.length === 0 ? (
                <p className="rounded-2xl gp-tile-soft p-4 text-sm text-[#64746D]">
                  Add a plant first to generate an IoT device key.
                </p>
              ) : (
                <div className="space-y-3">
                  {plants.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl gp-tile-soft px-4 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#111815]">{p.name}</p>
                        <p className="text-xs text-[#64746D]">
                          {p.has_device_key ? (
                            <>
                              Key active:{" "}
                              <code className="font-mono text-[#134E2E]">
                                {p.device_api_key_prefix}...
                              </code>
                            </>
                          ) : (
                            "No key generated yet"
                          )}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={p.has_device_key ? "outline" : "primary"}
                        isLoading={keyLoading && keyPlant?.id === p.id}
                        onClick={() => void handleGenerateKey(p)}
                        leftIcon={<KeyRound className="h-3.5 w-3.5" />}
                      >
                        {p.has_device_key ? "Rotate Key" : "Generate Key"}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === "model" && (
            <Card padding="lg" className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111815]">Model &amp; System Health</h2>
                <Badge tone={health?.status === "ok" ? "healthy" : "warning"}>
                  {health?.status?.toUpperCase() || "UNKNOWN"}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">ML Algorithm</p>
                  <p className="mt-1 text-lg font-bold text-[#111815]">
                    {health?.algorithm || "—"}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Model Version</p>
                  <p className="mt-1 text-lg font-bold text-[#111815]">
                    {health?.model_version || "—"}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Database Status</p>
                  <p className="mt-1 text-lg font-bold text-[#156239]">
                    {health?.database || "—"}
                  </p>
                </div>
                <div className="rounded-2xl gp-tile-soft p-4">
                  <p className="text-xs text-[#64746D]">Audited Training Set</p>
                  <p className="mt-1 text-lg font-bold text-[#111815]">2,998 rows</p>
                </div>
              </div>

              <div className="rounded-2xl gp-tile-soft p-4 text-sm leading-relaxed text-[#4A5852]">
                <p className="font-semibold text-[#134E2E]">Honest Engineering Audit Note</p>
                <p className="mt-1">
                  Two severe label-noise rows (`row[30]`, `row[33]`) were quarantined from the
                  original 3,000-row Mendeley dataset, reducing class overlap from 1,285 rows to 0.
                  Because Soil Moisture dominates the raw dataset, Greenpulse v2 layers{" "}
                  <strong>VPD (Vapor Pressure Deficit)</strong> and{" "}
                  <strong>per-plant guardrails</strong> alongside Logistic Regression probabilities.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Modal displaying newly generated device key once */}
      <Modal
        open={Boolean(generatedKey)}
        title={`Device Key Generated — ${keyPlant?.name ?? ""}`}
        description="Save this key in your Wokwi ESP32 sketch. For security, it will not be shown again."
        onClose={() => setGeneratedKey(null)}
        footer={
          <Button onClick={() => setGeneratedKey(null)}>Done</Button>
        }
      >
        {generatedKey && (
          <div className="flex items-center gap-2 rounded-2xl gp-tile-soft p-3">
            <code className="flex-1 break-all font-mono text-xs text-[#111815]">
              {generatedKey.device_api_key}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl gp-gradient-emerald px-3 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
