import {
  ArrowUpRight,
  Check,
  Cpu,
  HeartPulse,
  LogOut,
  Mail,
  Pencil,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useActivePlant } from "../hooks/useActivePlant";
import { useAuth } from "../hooks/useAuth";
import { profileService } from "../services/profile.service";
import { settingsService } from "../services/settings.service";
import type { SettingsWithPreviewResponse } from "../types/api";
import { formatDate, getInitials } from "../utils/format";

function formatSensitivity(preset?: string): string {
  if (!preset) return "Balanced";
  return preset.charAt(0).toUpperCase() + preset.slice(1);
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { plants, activePlant } = useActivePlant();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  const [bio, setBio] = useState(user?.bio || "");

  const [settingsData, setSettingsData] = useState<SettingsWithPreviewResponse | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    settingsService
      .get()
      .then((res) => {
        if (alive) setSettingsData(res);
      })
      .catch(() => {
        // Non-blocking fallback on stats tile
      })
      .finally(() => {
        if (alive) setLoadingSettings(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const totalPlants = plants.length;
  const needsWaterCount = plants.filter((p) => p.latest_reading?.need_water).length;
  const healthyCount = plants.filter(
    (p) => p.latest_reading && !p.latest_reading.need_water
  ).length;
  const iotCount = plants.filter((p) => p.has_device_key).length;

  const startEdit = () => {
    setName(user?.name || "");
    setAvatarUrl(user?.avatar_url || "");
    setBio(user?.bio || "");
    setSavedMsg(null);
    setError(null);
    setEditing(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await profileService.update({
        name: name.trim(),
        avatar_url: avatarUrl.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshUser();
      setEditing(false);
      setSavedMsg("Gardener identity updated in PostgreSQL.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const activeSettings = settingsData?.settings;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Gardener Profile
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Your indoor garden identity, live care overview, and active AI calibration profile.
          </p>
        </div>

        {!editing && (
          <Button
            variant="outline"
            onClick={startEdit}
            leftIcon={<Pencil className="h-4 w-4" />}
          >
            Edit identity
          </Button>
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

      {/* Gardener Identity Card */}
      <Card padding="lg">
        <div className="flex flex-wrap items-start gap-5">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="h-20 w-20 rounded-3xl object-cover shadow-[0_14px_28px_-10px_rgba(12,59,34,0.42)]"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl gp-gradient-emerald text-2xl font-bold text-white shadow-[0_16px_30px_-10px_rgba(12,59,34,0.52)]">
              {getInitials(user?.name || "GP")}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-[#111815]">
                {user?.name}
              </h2>
              {user?.is_demo && <Badge tone="info">Demo Account</Badge>}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full gp-tile-soft px-3 py-1 text-xs font-medium text-[#4A5852]">
                <Mail className="h-3.5 w-3.5 text-[#156239]" />
                {user?.email}
              </span>
              <span className="rounded-full gp-tile-soft px-3 py-1 text-xs text-[#64746D]">
                Member since {formatDate(user?.created_at)}
              </span>
            </div>

            {!editing && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4A5852]">
                {user?.bio || "No gardener bio added yet. Tell us what you love growing indoors."}
              </p>
            )}
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Display name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Avatar URL (optional)"
                type="url"
                placeholder="https://..."
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-bio" className="block text-sm font-medium text-[#111815]">
                Gardener bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                placeholder="e.g. Indoor herb grower experimenting with capacitive moisture sensors."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#D8E0DC] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder:text-[#64746D] focus:border-[#19633B] focus:outline-none focus:ring-2 focus:ring-[#19633B]/20"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save identity
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* 4 Live Care Stat Tiles (PostgreSQL-backed) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Stat 1: Plants Monitored */}
        <Link
          to="/plants"
          className="group flex min-h-[152px] flex-col justify-between rounded-3xl gp-gradient-card p-6 text-white shadow-[0_18px_38px_-14px_rgba(12,59,34,0.48)] transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
              <Sprout className="h-4 w-4 text-[#B7F0CF]" />
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#125230] transition-transform group-hover:scale-105">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
              Plants Monitored
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{totalPlants}</p>
            <p className="mt-1 truncate text-xs text-white/80">
              {activePlant ? `Active: ${activePlant.name}` : "No active plant yet"}
            </p>
          </div>
        </Link>

        {/* Stat 2: Plant Health */}
        <Card padding="md" interactive className="flex min-h-[152px] flex-col justify-between p-6">
          <div className="flex items-start justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
              <HeartPulse className="h-4 w-4" />
            </span>
            <Badge tone={needsWaterCount > 0 ? "warning" : "healthy"}>
              {needsWaterCount > 0 ? `${needsWaterCount} Thirsty` : "All Healthy"}
            </Badge>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64746D]">
              Plant Health
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#111815]">
              {healthyCount}
              <span className="ml-1 text-sm font-medium text-[#64746D]">
                / {totalPlants} healthy
              </span>
            </p>
            <p className="mt-1 text-xs text-[#64746D]">
              {needsWaterCount > 0
                ? `${needsWaterCount} plant${needsWaterCount === 1 ? "" : "s"} need watering`
                : "Every monitored plant is hydrated"}
            </p>
          </div>
        </Card>

        {/* Stat 3: IoT Devices */}
        <Link
          to="/settings"
          className="group flex min-h-[152px] flex-col justify-between rounded-3xl gp-tile gp-tile-interactive p-6"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
              <Cpu className="h-4 w-4" />
            </span>
            <Badge tone={iotCount > 0 ? "info" : "neutral"}>
              {iotCount > 0 ? "Connected" : "Manual"}
            </Badge>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64746D]">
              IoT Devices
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#111815]">{iotCount}</p>
            <p className="mt-1 text-xs text-[#64746D]">
              {iotCount > 0
                ? "Plants with active ESP32 device keys"
                : "Generate a key in Settings for Wokwi"}
            </p>
          </div>
        </Link>

        {/* Stat 4: Active AI Profile */}
        <Link
          to="/settings"
          className="group flex min-h-[152px] flex-col justify-between rounded-3xl gp-tile gp-tile-interactive p-6"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full gp-tile-soft text-[#125230] transition-transform group-hover:scale-105">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64746D]">
              Active AI Profile
            </p>
            <p className="mt-1 text-2xl font-bold text-[#111815]">
              {loadingSettings
                ? "Loading..."
                : formatSensitivity(activeSettings?.decision_sensitivity)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-[#64746D]">
              {activeSettings
                ? `Dry ${activeSettings.dry_soil_value} • Wet ${activeSettings.wet_soil_value}`
                : "Adjust anchors in Settings"}
            </p>
          </div>
        </Link>
      </div>

      {/* Session & Security Card */}
      <Card padding="lg" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl gp-gradient-emerald text-white shadow-[0_10px_20px_-8px_rgba(12,59,34,0.5)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#111815]">Session &amp; Security</h2>
              <Badge tone="healthy">JWT + Argon2id</Badge>
            </div>
            <p className="mt-1 text-sm text-[#4A5852]">
              Passwords are hashed with Argon2id and API sessions are authenticated via signed
              Bearer JWT tokens. Sign out safely on shared devices.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={handleLogout}
          leftIcon={<LogOut className="h-4 w-4" />}
        >
          Log out
        </Button>
      </Card>
    </div>
  );
}
