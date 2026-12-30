import {
  Check,
  Copy,
  KeyRound,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Sprout,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingSkeleton } from "../components/common/LoadingSkeleton";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { useActivePlant } from "../hooks/useActivePlant";
import { plantsService } from "../services/plants.service";
import type { DeviceKeyResponse, Plant } from "../types/api";

type PlantFilter = "all" | "needs_water" | "healthy" | "iot";
type PlantSort = "active" | "driest" | "newest" | "name";

const FILTER_OPTIONS: { key: PlantFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "needs_water", label: "Needs Watering" },
  { key: "healthy", label: "Healthy" },
  { key: "iot", label: "IoT Connected" },
];

export function PickPlantPage() {
  const {
    plants,
    activePlant,
    isLoadingPlants,
    plantsError,
    switchNonce,
    refreshPlants,
    pickPlant,
  } = useActivePlant();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PlantFilter>("all");
  const [sortBy, setSortBy] = useState<PlantSort>("active");

  const [pickingId, setPickingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Plant | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [keyPlant, setKeyPlant] = useState<Plant | null>(null);
  const [keyLoading, setKeyLoading] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<DeviceKeyResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const hasActiveFilters = query.trim().length > 0 || filter !== "all";

  const filteredPlants = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = plants.filter((p) => {
      if (q) {
        const matchesQuery =
          p.name.toLowerCase().includes(q) ||
          (p.scientific_name?.toLowerCase().includes(q) ?? false) ||
          (p.description?.toLowerCase().includes(q) ?? false);
        if (!matchesQuery) return false;
      }

      if (filter === "needs_water") {
        return Boolean(p.latest_reading?.need_water);
      }
      if (filter === "healthy") {
        return Boolean(p.latest_reading && !p.latest_reading.need_water);
      }
      if (filter === "iot") {
        return p.has_device_key;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "active") {
        if (a.id === activePlant?.id) return -1;
        if (b.id === activePlant?.id) return 1;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "driest") {
        const ma = a.latest_reading?.soil_moisture_pct ?? 999;
        const mb = b.latest_reading?.soil_moisture_pct ?? 999;
        return ma - mb;
      }
      if (sortBy === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return a.name.localeCompare(b.name);
    });
  }, [plants, activePlant?.id, query, filter, sortBy]);

  const handlePick = async (plantId: number) => {
    setActionError(null);
    setPickingId(plantId);
    try {
      await pickPlant(plantId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not activate plant.");
    } finally {
      setPickingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await plantsService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await refreshPlants();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not delete plant.");
    } finally {
      setDeleting(false);
    }
  };

  const openKeyModal = (plant: Plant) => {
    setKeyPlant(plant);
    setGeneratedKey(null);
    setCopied(false);
    setActionError(null);
  };

  const handleGenerateKey = async () => {
    if (!keyPlant) return;
    setKeyLoading(true);
    try {
      const res = await plantsService.generateDeviceKey(keyPlant.id);
      setGeneratedKey(res);
      await refreshPlants();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not generate device key.");
    } finally {
      setKeyLoading(false);
    }
  };

  const handleCopyKey = async () => {
    if (!generatedKey) return;
    await navigator.clipboard.writeText(generatedKey.device_api_key);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Pick Your Plant!
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Select the active plant for Dashboard, Monitoring, and History views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/plants/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Add plant</Button>
          </Link>
        </div>
      </div>

      {/* Floating Search + Filter + Sort Toolbar */}
      <div className="gp-tile rounded-3xl p-4 space-y-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746D]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by plant name, species, or notes..."
              className="w-full rounded-full gp-tile-soft py-2.5 pl-10 pr-9 text-sm text-[#111815] placeholder:text-[#64746D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#19633B]/25 transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64746D] hover:bg-[#DCE5DF]/60 hover:text-[#111815] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full gp-tile-soft px-3.5 py-2 text-xs text-[#4A5852]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#156239]" />
              <label htmlFor="plant-sort" className="font-medium">
                Sort
              </label>
              <select
                id="plant-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PlantSort)}
                className="bg-transparent font-semibold text-[#111815] focus:outline-none cursor-pointer"
              >
                <option value="active">Active First</option>
                <option value="driest">Driest First</option>
                <option value="newest">Newest</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>

            <span className="rounded-full bg-[#EEF7F2] px-3 py-2 text-xs font-semibold tabular-nums text-[#156239]">
              Showing {filteredPlants.length} of {plants.length}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilter(opt.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "gp-btn-gradient text-white"
                    : "gp-tile-soft text-[#4A5852] hover:bg-[#E7F3EC] hover:text-[#125230]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="ml-1 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#842029] hover:bg-[#FCE0E3] transition cursor-pointer"
            >
              <X className="h-3 w-3" /> Reset filters
            </button>
          )}
        </div>
      </div>

      {(plantsError || actionError) && (
        <ErrorBanner
          message={actionError || plantsError || ""}
          onDismiss={() => setActionError(null)}
          onRetry={() => void refreshPlants()}
        />
      )}

      {isLoadingPlants ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <LoadingSkeleton className="h-[340px] rounded-[2rem]" />
          <LoadingSkeleton className="h-[340px] rounded-[2rem]" />
          <LoadingSkeleton className="h-[340px] rounded-[2rem]" />
        </div>
      ) : filteredPlants.length === 0 ? (
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title={hasActiveFilters ? "No matching plants found" : "No plants added yet"}
          description={
            hasActiveFilters
              ? "No plants matched your current search or status filter. Try resetting filters."
              : "Create your first indoor plant profile to start tracking readings."
          }
          action={
            hasActiveFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Reset filters
              </Button>
            ) : (
              <Link to="/plants/new">
                <Button leftIcon={<Plus className="h-4 w-4" />}>Add your first plant</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredPlants.map((plant) => {
            const isSelected = plant.id === activePlant?.id;
            const justPicked = isSelected && switchNonce > 0;
            const latest = plant.latest_reading;

            return (
              <div
                key={justPicked ? `${plant.id}-${switchNonce}` : plant.id}
                className={`relative flex flex-col rounded-[2rem] gp-gradient-card p-5 text-white shadow-[0_20px_42px_-16px_rgba(12,59,34,0.48)] transition-transform duration-200 hover:-translate-y-1 ${
                  justPicked
                    ? "gp-plant-pop gp-shimmer-once gp-glow-flash ring-2 ring-[#4ADE80]/80"
                    : ""
                }`}
              >
                {/* Crisp white rounded photo container (Figma Image 3 signature) */}
                <div className="relative overflow-hidden rounded-[1.5rem] bg-white p-3 shadow-[inset_0_2px_6px_rgba(12,59,34,0.06)]">
                  {plant.photo_url ? (
                    <img
                      src={plant.photo_url}
                      alt={plant.name}
                      className="h-48 w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="flex h-48 w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#EEF8F2] to-[#D2ECDD] text-[#134E2E]">
                      <Sprout className="h-16 w-16 stroke-[1.5]" />
                      <span className="mt-2 text-xs font-medium text-[#156239]">
                        Min {plant.min_soil_moisture}% guardrail
                      </span>
                    </div>
                  )}

                  {latest && (
                    <span
                      className={`absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums shadow-[0_8px_18px_-6px_rgba(12,59,34,0.38),inset_0_1px_0_rgba(255,255,255,0.85)] ${
                        latest.need_water
                          ? "bg-gradient-to-br from-[#FFF6D6] to-[#FDE6A4] text-[#7D4406]"
                          : "bg-gradient-to-br from-[#DDF5E8] to-[#C2EBDA] text-[#0D4F30]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          latest.need_water ? "bg-[#D97706]" : "bg-[#198754]"
                        }`}
                      />
                      {latest.soil_moisture_pct.toFixed(0)}%
                    </span>
                  )}
                </div>

                <div className="mt-4 text-center">
                  <h2 className="text-xl font-bold tracking-tight">{plant.name}</h2>
                  <p className="mt-0.5 text-xs italic text-white/75">
                    {plant.scientific_name || plant.growth_status}
                  </p>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    disabled={isSelected || pickingId === plant.id}
                    onClick={() => void handlePick(plant.id)}
                    className={`flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition cursor-pointer ${
                      isSelected
                        ? "bg-white text-[#0C3B22] shadow-[0_8px_18px_-6px_rgba(0,0,0,0.28)] cursor-default"
                        : "bg-white/12 text-white ring-1 ring-white/40 hover:bg-white/22"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-4 w-4" /> Plant Picked
                      </>
                    ) : pickingId === plant.id ? (
                      "Activating..."
                    ) : (
                      <>
                        <Plus className="h-4 w-4" /> Pick plant
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 pt-1 text-xs font-medium">
                  <Link
                    to={`/plants/${plant.id}/edit`}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-white/10 py-2 text-white/90 transition hover:bg-white/20"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => openKeyModal(plant)}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-white/10 py-2 text-white/90 transition hover:bg-white/20 cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" /> IoT Key
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(plant)}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-[#B02A37]/30 py-2 text-[#FFD6DA] transition hover:bg-[#B02A37]/55 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? "plant"}?`}
        description="This permanently removes the plant along with all of its sensor readings and notifications."
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" isLoading={deleting} onClick={() => void handleConfirmDelete()}>
              Delete plant
            </Button>
          </>
        }
      >
        <p className="rounded-2xl gp-tile-soft p-4 text-sm text-[#4A5852]">
          If this is your active plant, Greenpulse will automatically select another plant from your
          collection.
        </p>
      </Modal>

      {/* IoT Device Key Modal */}
      <Modal
        open={Boolean(keyPlant)}
        title={`IoT Device Key — ${keyPlant?.name ?? ""}`}
        description="Authenticate your Wokwi ESP32 simulation or physical sensor node via the X-Device-Key header."
        onClose={() => setKeyPlant(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setKeyPlant(null)}>
              Close
            </Button>
            <Button isLoading={keyLoading} onClick={() => void handleGenerateKey()}>
              {keyPlant?.has_device_key ? "Rotate Key" : "Generate Key"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {keyPlant?.has_device_key && !generatedKey && (
            <div className="rounded-2xl gp-tile-soft p-4 text-sm text-[#4A5852]">
              Active key prefix:{" "}
              <code className="rounded bg-[#E2ECE6] px-2 py-0.5 font-mono text-xs text-[#0C3B22]">
                {keyPlant.device_api_key_prefix}...
              </code>
              <p className="mt-2 text-xs text-[#64746D]">
                Generating a new key immediately invalidates the old one.
              </p>
            </div>
          )}

          {generatedKey ? (
            <div className="space-y-3 rounded-2xl bg-[#EEF7F2] p-4">
              <p className="text-xs font-semibold text-[#134E2E]">
                Copy this key now — it will only be shown once!
              </p>
              <div className="flex items-center gap-2 rounded-xl bg-white p-3 shadow-sm">
                <code className="flex-1 break-all font-mono text-xs text-[#111815]">
                  {generatedKey.device_api_key}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyKey()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg gp-gradient-emerald px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          ) : (
            !keyPlant?.has_device_key && (
              <p className="rounded-2xl gp-tile-soft p-4 text-sm text-[#4A5852]">
                No device key generated yet. Click <strong>Generate Key</strong> to connect an ESP32
                sending POST requests to <code className="font-mono text-xs">/api/v1/iot/ingest</code>.
              </p>
            )
          )}
        </div>
      </Modal>
    </div>
  );
}
