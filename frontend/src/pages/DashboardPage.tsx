import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Droplets,
  Flame,
  Plus,
  ShieldAlert,
  Sprout,
  Thermometer,
  Wind,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { DashboardSkeleton } from "../components/common/LoadingSkeleton";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useActivePlant } from "../hooks/useActivePlant";
import {
  computeVpdFromInputs,
  formatConfidence,
  formatDate,
  formatRelativeTime,
} from "../utils/format";

function getVpdGuidanceText(status: "Low" | "Optimal" | "High"): string {
  if (status === "Low") {
    return "Low evaporative demand; soil dries slowly. Avoid overwatering when moisture is already adequate.";
  }
  if (status === "Optimal") {
    return "Healthy transpiration range for most indoor medium-moisture potted plants.";
  }
  return "Warm, dry air accelerates evaporation. Monitor soil moisture closely between waterings.";
}

function DarkTrackerClockCard({ lastSyncLabel }: { lastSyncLabel: string }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");

  return (
    <div className="rounded-3xl gp-dark-tracker p-6 text-white shadow-[0_18px_38px_-14px_rgba(9,43,24,0.58)] transition-transform duration-200 hover:-translate-y-0.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#B7F0CF]">Time Tracker</p>
      <div className="mt-4 flex items-baseline justify-center gap-1.5 tabular-nums">
        <span className="text-3xl font-bold tracking-tight sm:text-[34px]">{hh}</span>
        <span className="text-2xl font-bold text-white/55">:</span>
        <span className="text-3xl font-bold tracking-tight sm:text-[34px]">{mm}</span>
        <span className="text-2xl font-bold text-white/55">:</span>
        <span className="text-3xl font-bold tracking-tight sm:text-[34px]">{ss}</span>
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-white/80">
        <span className="h-2 w-2 rounded-full bg-[#4ADE80] shadow-[0_0_8px_#4ADE80]" />
        <span>Last reading • {lastSyncLabel}</span>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const {
    plants,
    activePlant,
    isLoadingPlants,
    plantsError,
    switchNonce,
    refreshPlants,
    pickPlant,
  } = useActivePlant();
  const [switchingId, setSwitchingId] = useState<number | null>(null);

  if (isLoadingPlants) {
    return <DashboardSkeleton />;
  }

  const latest = activePlant?.latest_reading ?? null;
  const vpd = latest ? computeVpdFromInputs(latest.temperature_c, latest.air_humidity_pct) : null;
  const isGuardrail = latest?.decision_source === "emergency_guardrail";
  const moisturePct = latest ? Math.max(0, Math.min(100, latest.soil_moisture_pct)) : 0;
  const guardrailPct = activePlant ? Math.max(0, Math.min(100, activePlant.min_soil_moisture)) : 30;

  const handleQuickSwitch = async (plantId: number) => {
    if (plantId === activePlant?.id) return;
    setSwitchingId(plantId);
    try {
      await pickPlant(plantId);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Welcome to Greenpulse! Monitor your plant&apos;s condition with hybrid AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/plants">
            <Button variant="outline" leftIcon={<Plus className="h-4 w-4" />}>
              Pick plant
            </Button>
          </Link>
          <Link to="/plants/new">
            <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />}>
              Add plant
            </Button>
          </Link>
        </div>
      </div>

      {plantsError && <ErrorBanner message={plantsError} onRetry={() => void refreshPlants()} />}

      {!activePlant ? (
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title="No plants in your workspace yet"
          description="Add your first indoor potted plant to start logging sensor readings and receiving calibrated AI watering recommendations."
          action={
            <Link to="/plants/new">
              <Button leftIcon={<Plus className="h-4 w-4" />}>Add your first plant</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* ROW 1: 4 Tall Proportional Donezo-Style KPI Bento Tiles */}
          <div
            key={`kpi-${activePlant.id}-${switchNonce}`}
            className="gp-plant-pop grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Tile 1: Hero Emerald Gradient Card */}
            <Link
              to="/monitoring/soil-moisture"
              className={`relative gp-shimmer-once group flex min-h-[162px] flex-col justify-between rounded-3xl gp-gradient-card p-6 text-white shadow-[0_18px_38px_-14px_rgba(12,59,34,0.48)] transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#289E5D] ${
                switchNonce > 0 ? "gp-glow-flash" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                    <Droplets className="h-4 w-4 text-[#B7F0CF]" />
                  </span>
                  <p className="text-sm font-semibold text-white/95">Soil Moisture</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#125230] shadow-sm transition-transform group-hover:scale-105">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-4">
                <p className="text-4xl font-bold tracking-tight tabular-nums">
                  {latest ? `${latest.soil_moisture_pct.toFixed(1)}%` : "—"}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-white/85">
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium">
                    Min {activePlant.min_soil_moisture}%
                  </span>
                  <span>
                    {latest
                      ? latest.need_water
                        ? "Below ideal level"
                        : "Adequately hydrated"
                      : "No reading yet"}
                  </span>
                </div>
              </div>
            </Link>

            {/* Tile 2: Temperature */}
            <Link
              to="/monitoring/temperature"
              className="group flex min-h-[162px] flex-col justify-between rounded-3xl gp-tile gp-tile-interactive p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
                    <Thermometer className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-semibold text-[#111815]">Temperature</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#125230] transition-transform group-hover:scale-105">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-4">
                <p className="text-4xl font-bold tracking-tight tabular-nums text-[#111815]">
                  {latest ? `${latest.temperature_c.toFixed(1)}°C` : "—"}
                </p>
                <p className="mt-2.5 text-xs text-[#64746D]">
                  {latest
                    ? latest.temperature_c > 30
                      ? "Warm — faster soil drying"
                      : latest.temperature_c < 18
                      ? "Cool indoor climate"
                      : "Comfortable indoor range"
                    : "Awaiting sensor data"}
                </p>
              </div>
            </Link>

            {/* Tile 3: Air Humidity */}
            <Link
              to="/monitoring/humidity"
              className="group flex min-h-[162px] flex-col justify-between rounded-3xl gp-tile gp-tile-interactive p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
                    <Wind className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-semibold text-[#111815]">Air Humidity</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#125230] transition-transform group-hover:scale-105">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-4">
                <p className="text-4xl font-bold tracking-tight tabular-nums text-[#111815]">
                  {latest ? `${latest.air_humidity_pct.toFixed(1)}%` : "—"}
                </p>
                <p className="mt-2.5 text-xs text-[#64746D]">
                  {latest
                    ? latest.air_humidity_pct < 45
                      ? "Dry air — higher evaporation"
                      : latest.air_humidity_pct > 75
                      ? "Humid air — slower drying"
                      : "Balanced ambient moisture"
                    : "Awaiting sensor data"}
                </p>
              </div>
            </Link>

            {/* Tile 4: VPD (Evaporation) */}
            <Link
              to="/monitoring/vpd"
              className="group flex min-h-[162px] flex-col justify-between rounded-3xl gp-tile gp-tile-interactive p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
                    <Sprout className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-semibold text-[#111815]">VPD (Stress)</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#125230] transition-transform group-hover:scale-105">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-4">
                <p className="text-4xl font-bold tracking-tight tabular-nums text-[#111815]">
                  {latest ? `${latest.vpd_kpa.toFixed(2)}` : "—"}
                  {latest && (
                    <span className="ml-1 text-base font-semibold text-[#64746D]">kPa</span>
                  )}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  {vpd ? (
                    <Badge
                      tone={
                        vpd.status === "Optimal"
                          ? "healthy"
                          : vpd.status === "High"
                          ? "warning"
                          : "info"
                      }
                    >
                      {vpd.status} Evaporation
                    </Badge>
                  ) : (
                    <span className="text-xs text-[#64746D]">Computed from Temp &amp; RH</span>
                  )}
                </div>
              </div>
            </Link>
          </div>

          {/* ROW 2: 3 Balanced Tall Columns (never flat or stretched) */}
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            {/* LEFT (5 cols): Tall Active Plant Showcase */}
            <Card
              key={`plant-${activePlant.id}-${switchNonce}`}
              padding="lg"
              className="gp-plant-pop flex flex-col justify-between lg:col-span-5"
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-[#64746D]">
                    Active Plant
                  </h2>
                  <Link
                    to={`/plants/${activePlant.id}/edit`}
                    className="text-xs font-semibold text-[#156239] hover:underline"
                  >
                    Edit details
                  </Link>
                </div>

                {activePlant.photo_url ? (
                  <img
                    src={activePlant.photo_url}
                    alt={activePlant.name}
                    className="h-52 w-full rounded-[1.5rem] object-cover shadow-[0_16px_34px_-14px_rgba(12,59,34,0.28)]"
                  />
                ) : (
                  <div className="flex h-52 w-full flex-col items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-[#DFF2E8] via-[#EEF8F2] to-[#BFE4D0] text-[#0F4A2B] shadow-[0_16px_32px_-16px_rgba(12,59,34,0.28),inset_0_1px_0_rgba(255,255,255,0.85)]">
                    <Sprout className="h-20 w-20 stroke-[1.4]" />
                    <span className="mt-2 text-xs font-semibold tracking-wide text-[#156239]">
                      Indoor Potted Plant
                    </span>
                  </div>
                )}

                <div className="mt-5">
                  <h3 className="text-2xl font-bold tracking-tight text-[#111815]">
                    {activePlant.name}
                  </h3>
                  {activePlant.scientific_name && (
                    <p className="mt-0.5 text-sm italic text-[#4A5852]">
                      {activePlant.scientific_name}
                    </p>
                  )}

                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#64746D]">Planted on</dt>
                      <dd className="font-semibold text-[#111815]">
                        {formatDate(activePlant.planted_on)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#64746D]">Grow status</dt>
                      <dd className="font-semibold text-[#111815]">{activePlant.growth_status}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#64746D]">Min guardrail</dt>
                      <dd className="font-semibold text-[#156239]">
                        {activePlant.min_soil_moisture}% soil moisture
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="mt-5 rounded-2xl gp-tile-soft p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#156239]">
                  Description &amp; Notes
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A5852]">
                  {activePlant.description ||
                    activePlant.notes ||
                    "No description added yet. Add care notes in Edit Plant."}
                </p>
              </div>
            </Card>

            {/* CENTER (4 cols): Tall AI Watering Recommendation & Hybrid Insights */}
            <Card
              key={`ai-${activePlant.id}-${switchNonce}`}
              padding="lg"
              className={`relative gp-plant-pop gp-shimmer-once flex flex-col justify-between lg:col-span-4 ${
                switchNonce > 0 ? "gp-glow-flash" : ""
              }`}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#111815]">AI Watering Decision</h2>
                  {latest && (
                    <Badge tone={isGuardrail ? "danger" : "info"}>
                      {isGuardrail ? "Guardrail" : "ML Model"}
                    </Badge>
                  )}
                </div>

                {/* Lush gradient pill status bar */}
                <div className="flex rounded-full gp-gradient-emerald p-1.5 text-xs font-bold shadow-[inset_0_2px_6px_rgba(0,0,0,0.22),0_12px_22px_-12px_rgba(12,59,34,0.5)]">
                  <div
                    className={`flex-1 rounded-full py-2.5 text-center transition ${
                      latest?.need_water
                        ? "bg-white text-[#0C3B22] shadow-[0_4px_10px_rgba(0,0,0,0.18)]"
                        : "text-white/75"
                    }`}
                  >
                    NEEDS WATER
                  </div>
                  <div
                    className={`flex-1 rounded-full py-2.5 text-center transition ${
                      latest && !latest.need_water
                        ? "bg-white text-[#0C3B22] shadow-[0_4px_10px_rgba(0,0,0,0.18)]"
                        : "text-white/75"
                    }`}
                  >
                    HEALTHY
                  </div>
                </div>

                {/* Moisture vs Guardrail visual meter */}
                <div className="rounded-2xl gp-tile-soft p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#4A5852]">Moisture vs Guardrail</span>
                    <span className="font-bold tabular-nums text-[#111815]">
                      {latest ? `${moisturePct.toFixed(1)}% / ${guardrailPct}% min` : "No data"}
                    </span>
                  </div>
                  <div className="relative h-3 w-full overflow-visible rounded-full bg-[#DCE6E0]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        latest?.need_water
                          ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B]"
                          : "gp-gradient-emerald"
                      }`}
                      style={{ width: `${latest ? moisturePct : 0}%` }}
                    />
                    <div
                      title={`Minimum guardrail: ${guardrailPct}%`}
                      className="absolute -top-1 bottom-[-4px] w-0.5 rounded-full bg-[#842029]"
                      style={{ left: `${guardrailPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#64746D]">
                    <span>
                      ML Confidence:{" "}
                      <strong className="tabular-nums text-[#111815]">
                        {latest ? formatConfidence(latest.ml_probability) : "—"}
                      </strong>
                    </span>
                    <span>{latest ? formatRelativeTime(latest.created_at) : "—"}</span>
                  </div>
                </div>

                {/* Agronomic VPD Context */}
                <div className="rounded-2xl gp-tile-soft p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#156239]">
                      Agronomic VPD Insight
                    </p>
                    {vpd && (
                      <Badge
                        tone={
                          vpd.status === "Optimal"
                            ? "healthy"
                            : vpd.status === "High"
                            ? "warning"
                            : "info"
                        }
                      >
                        {vpd.kpa.toFixed(2)} kPa
                      </Badge>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4A5852]">
                    {vpd
                      ? getVpdGuidanceText(vpd.status)
                      : "Log a sensor reading to calculate Vapor Pressure Deficit and microclimate guidance."}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link to="/monitoring" className="flex-1 min-w-[130px]">
                  <Button fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Log Reading
                  </Button>
                </Link>
                <Link to="/control">
                  <Button variant="outline" leftIcon={<Flame className="h-4 w-4" />}>
                    Simulate
                  </Button>
                </Link>
              </div>
            </Card>

            {/* RIGHT (3 cols): Reminders + Textured Dark Clock + Quick Plant List */}
            <div className="flex flex-col gap-5 lg:col-span-3">
              {/* Reminders */}
              <Card padding="md" interactive>
                <h3 className="text-sm font-semibold text-[#111815]">Reminders</h3>
                {latest && latest.need_water ? (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex items-center gap-2">
                      {isGuardrail ? (
                        <ShieldAlert className="h-5 w-5 shrink-0 text-[#B02A37]" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706]" />
                      )}
                      <p className="text-sm font-bold text-[#111815]">
                        {isGuardrail ? "Soil critically dry" : "Watering needed"}
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-[#4A5852]">
                      <strong>{activePlant.name}</strong> is at{" "}
                      {latest.soil_moisture_pct.toFixed(1)}% moisture (guardrail{" "}
                      {activePlant.min_soil_moisture}%).
                    </p>
                    <Link
                      to="/monitoring"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#156239] hover:underline"
                    >
                      Mark watered <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ) : (
                  <div className="mt-3 flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#19633B]" />
                    <div>
                      <p className="text-sm font-semibold text-[#111815]">All clear today</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4A5852]">
                        No urgent watering alerts for {activePlant.name}.
                      </p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Textured Dark Emerald Time Tracker */}
              <DarkTrackerClockCard
                lastSyncLabel={latest ? formatRelativeTime(latest.created_at) : "Never"}
              />

              {/* Quick Plant Switcher (Donezo mini-list style) */}
              <Card padding="md" className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#111815]">My Plants</h3>
                  <Link
                    to="/plants/new"
                    className="rounded-full bg-[#EEF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#156239] hover:bg-[#D8EEE2]"
                  >
                    + New
                  </Link>
                </div>

                <div className="mt-3 space-y-2">
                  {plants.slice(0, 4).map((p) => {
                    const isCurrent = p.id === activePlant.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={switchingId === p.id}
                        onClick={() => void handleQuickSwitch(p.id)}
                        className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                          isCurrent
                            ? "bg-gradient-to-r from-[#E6F4EC] to-[#F4FBF7] font-semibold text-[#0C3B22] shadow-[0_4px_12px_-6px_rgba(12,59,34,0.22)]"
                            : "text-[#4A5852] hover:bg-[#F3F8F5]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {p.photo_url ? (
                            <div className="relative h-8 w-8 shrink-0">
                              <img
                                src={p.photo_url}
                                alt={p.name}
                                className="h-8 w-8 rounded-full object-cover shadow-[0_4px_10px_-4px_rgba(12,59,34,0.35)]"
                              />
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                                  p.latest_reading?.need_water
                                    ? "bg-[#D97706]"
                                    : "bg-[#198754]"
                                }`}
                              />
                            </div>
                          ) : (
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                p.latest_reading?.need_water
                                  ? "bg-[#FFF3CD] text-[#8A4B08]"
                                  : "bg-[#DDF5E8] text-[#0D4F30]"
                              }`}
                            >
                              <Sprout className="h-4 w-4" />
                            </span>
                          )}
                          <span className="truncate font-medium">{p.name}</span>
                        </div>
                        <span className="ml-2 shrink-0 tabular-nums text-[11px] text-[#64746D]">
                          {p.latest_reading
                            ? `${p.latest_reading.soil_moisture_pct.toFixed(0)}%`
                            : "—"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
