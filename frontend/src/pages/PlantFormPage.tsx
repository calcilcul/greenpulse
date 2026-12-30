import { ArrowLeft, Check, Sprout } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { LoadingSkeleton } from "../components/common/LoadingSkeleton";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useActivePlant } from "../hooks/useActivePlant";
import { plantsService } from "../services/plants.service";
import { settingsService } from "../services/settings.service";
import { CURATED_PLANT_PHOTOS } from "../utils/plantPhotos";

export function PlantFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { refreshPlants } = useActivePlant();

  const [name, setName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [plantedOn, setPlantedOn] = useState("");
  const [growthStatus, setGrowthStatus] = useState("Healthy — Growing steadily");
  const [minSoilMoisture, setMinSoilMoisture] = useState(30);
  const [photoUrl, setPhotoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (isEdit && id) {
          const plant = await plantsService.get(Number(id));
          if (!active) return;
          setName(plant.name);
          setScientificName(plant.scientific_name || "");
          setPlantedOn(plant.planted_on || "");
          setGrowthStatus(plant.growth_status);
          setMinSoilMoisture(plant.min_soil_moisture);
          setPhotoUrl(plant.photo_url || "");
          setDescription(plant.description || "");
          setNotes(plant.notes || "");
        } else {
          const res = await settingsService.get();
          if (!active) return;
          setMinSoilMoisture(res.settings.default_moisture_threshold);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load form defaults.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [isEdit, id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        scientific_name: scientificName.trim() || null,
        planted_on: plantedOn || null,
        growth_status: growthStatus.trim() || "Healthy — Growing steadily",
        min_soil_moisture: Number(minSoilMoisture),
        photo_url: photoUrl.trim() || null,
        description: description.trim() || null,
        notes: notes.trim() || null,
      };
      if (isEdit && id) {
        await plantsService.update(Number(id), payload);
      } else {
        await plantsService.create(payload);
      }
      await refreshPlants();
      navigate("/plants");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save plant.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton className="h-10 w-56" />
        <LoadingSkeleton className="h-[440px] rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            {isEdit ? "Edit Plant" : "Add Plant"}
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            {isEdit
              ? "Update plant profile details and emergency moisture guardrail."
              : "Add a new indoor potted plant to track its moisture and microclimate."}
          </p>
        </div>

        <Link to="/plants">
          <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Plants
          </Button>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Preview Column */}
        <Card padding="lg" className="flex flex-col items-center text-center lg:col-span-4">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#64746D]">
            Live Preview
          </p>
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={name || "Plant preview"}
              className="h-56 w-56 rounded-[1.75rem] object-cover shadow-[0_18px_36px_-14px_rgba(12,59,34,0.28)]"
            />
          ) : (
            <div className="flex h-56 w-56 flex-col items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-[#DFF2E8] via-[#EEF8F2] to-[#BFE4D0] text-[#0F4A2B] shadow-[0_16px_32px_-16px_rgba(12,59,34,0.26)]">
              <Sprout className="h-20 w-20 stroke-[1.4]" />
              <span className="mt-2 text-xs font-semibold text-[#156239]">No photo URL</span>
            </div>
          )}

          <h2 className="mt-5 text-xl font-bold text-[#111815]">{name || "Plant Name"}</h2>
          <p className="mt-0.5 text-sm italic text-[#4A5852]">
            {scientificName || "Scientific name"}
          </p>
          <span className="mt-3 rounded-full bg-[#EEF7F2] px-3 py-1 text-xs font-semibold text-[#156239]">
            Guardrail: {minSoilMoisture}% minimum
          </span>
        </Card>

        {/* Form Fields Column */}
        <Card padding="lg" className="space-y-5 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Plant name"
              required
              placeholder="e.g. Sweet Basil"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Scientific name"
              placeholder="e.g. Ocimum basilicum"
              value={scientificName}
              onChange={(e) => setScientificName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Planted on"
              type="date"
              value={plantedOn}
              onChange={(e) => setPlantedOn(e.target.value)}
            />
            <Input
              label="Growth status"
              placeholder="Healthy — Growing steadily"
              value={growthStatus}
              onChange={(e) => setGrowthStatus(e.target.value)}
            />
          </div>

          <div className="rounded-2xl gp-tile-soft p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="min_soil_moisture" className="text-sm font-semibold text-[#111815]">
                Min soil moisture guardrail (%)
              </label>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-bold tabular-nums text-[#156239] shadow-sm">
                {minSoilMoisture}%
              </span>
            </div>
            <input
              id="min_soil_moisture"
              type="range"
              min={5}
              max={80}
              step={1}
              value={minSoilMoisture}
              onChange={(e) => setMinSoilMoisture(Number(e.target.value))}
              className="w-full accent-[#156239] cursor-pointer"
            />
            <p className="text-xs text-[#64746D]">
              If soil moisture drops below this safety floor, Greenpulse triggers an{" "}
              <strong>Emergency Guardrail</strong> alert even if the ML model is uncertain.
            </p>
          </div>

          {/* Curated Plant Photo Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#111815]">Choose a curated photo</p>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl("")}
                  className="text-xs font-semibold text-[#64746D] hover:text-[#842029] cursor-pointer"
                >
                  Clear photo
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {CURATED_PLANT_PHOTOS.map((item) => {
                const selected = photoUrl === item.url;
                return (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setPhotoUrl(item.url)}
                    title={`${item.name} — ${item.credit}`}
                    className={`group relative overflow-hidden rounded-2xl p-1.5 text-left transition cursor-pointer ${
                      selected
                        ? "bg-gradient-to-br from-[#DDF5E8] to-[#C2EBDA] shadow-[0_10px_22px_-10px_rgba(21,98,57,0.45)] ring-2 ring-[#156239]"
                        : "gp-tile-soft hover:-translate-y-0.5 hover:bg-[#E7F3EC]"
                    }`}
                  >
                    <div className="relative overflow-hidden rounded-xl">
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-20 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full gp-gradient-emerald text-white shadow">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate px-0.5 text-[11px] font-semibold text-[#111815]">
                      {item.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            label="Photo URL (optional)"
            type="url"
            placeholder="https://..."
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
          />

          <div className="space-y-1.5">
            <label htmlFor="plant-desc" className="block text-sm font-medium text-[#111815]">
              Description
            </label>
            <textarea
              id="plant-desc"
              rows={3}
              placeholder="Pot location, soil type, light exposure..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#D8E0DC] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder:text-[#64746D] focus:border-[#19633B] focus:outline-none focus:ring-2 focus:ring-[#19633B]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plant-notes" className="block text-sm font-medium text-[#111815]">
              Care notes (optional)
            </label>
            <textarea
              id="plant-notes"
              rows={2}
              placeholder="Watering tips or reminders..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#D8E0DC] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder:text-[#64746D] focus:border-[#19633B] focus:outline-none focus:ring-2 focus:ring-[#19633B]/20"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Link to="/plants">
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </Link>
            <Button type="submit" isLoading={saving}>
              {isEdit ? "Save changes" : "Save plant"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
