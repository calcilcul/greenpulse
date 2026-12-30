import {
  Check,
  Copy,
  KeyRound,
  Pencil,
  Plus,
  Sprout,
  Trash2,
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

export function PickPlantPage() {
  const {
    plants,
    activePlant,
    isLoadingPlants,
    plantsError,
    searchQuery,
    setSearchQuery,
    refreshPlants,
    pickPlant,
  } = useActivePlant();

  const [pickingId, setPickingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Plant | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [keyPlant, setKeyPlant] = useState<Plant | null>(null);
  const [keyLoading, setKeyLoading] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<DeviceKeyResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const filteredPlants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return plants;
    return plants.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.scientific_name?.toLowerCase().includes(q) ?? false) ||
        (p.description?.toLowerCase().includes(q) ?? false)
    );
  }, [plants, searchQuery]);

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
          {searchQuery && (
            <Button variant="secondary" size="sm" onClick={() => setSearchQuery("")}>
              Clear filter &ldquo;{searchQuery}&rdquo;
            </Button>
          )}
          <Link to="/plants/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Add plant</Button>
          </Link>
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
          title={searchQuery ? "No matching plants found" : "No plants added yet"}
          description={
            searchQuery
              ? `No plants matched "${searchQuery}". Try clearing the search filter.`
              : "Create your first indoor plant profile to start tracking readings."
          }
          action={
            searchQuery ? (
              <Button variant="outline" onClick={() => setSearchQuery("")}>
                Clear search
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
            const latest = plant.latest_reading;

            return (
              <div
                key={plant.id}
                className="flex flex-col rounded-[2rem] gp-gradient-card p-5 text-white shadow-[0_20px_42px_-16px_rgba(12,59,34,0.48)] transition-transform duration-200 hover:-translate-y-1"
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
                      className={`absolute right-5 top-5 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${
                        latest.need_water
                          ? "bg-[#FFF3CD] text-[#8A4B08]"
                          : "bg-[#D1E7DD] text-[#0F5132]"
                      }`}
                    >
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
