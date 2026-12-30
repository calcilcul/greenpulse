import { Pencil, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useAuth } from "../hooks/useAuth";
import { profileService } from "../services/profile.service";
import { formatDate, getInitials } from "../utils/format";

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState(user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  const [country, setCountry] = useState(user?.country || "");
  const [city, setCity] = useState(user?.city || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [bio, setBio] = useState(user?.bio || "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const startEdit = () => {
    setName(user?.name || "");
    setAvatarUrl(user?.avatar_url || "");
    setCountry(user?.country || "");
    setCity(user?.city || "");
    setPhone(user?.phone || "");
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
        country: country.trim() || null,
        city: city.trim() || null,
        phone: phone.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshUser();
      setEditing(false);
      setSavedMsg("Profile updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
            Profile
          </h1>
          <p className="mt-1 text-sm text-[#4A5852]">
            Manage your account biodata saved in PostgreSQL.
          </p>
        </div>

        {!editing && (
          <Button
            variant="outline"
            onClick={startEdit}
            leftIcon={<Pencil className="h-4 w-4" />}
          >
            Edit profile
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {savedMsg && (
        <div className="rounded-2xl bg-[#D1E7DD] px-4 py-3 text-sm font-medium text-[#0F5132]">
          {savedMsg}
        </div>
      )}

      <Card padding="lg" className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-5">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="h-20 w-20 rounded-full object-cover shadow-[0_12px_24px_-8px_rgba(12,59,34,0.35)]"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full gp-gradient-emerald text-2xl font-bold text-white shadow-[0_14px_28px_-10px_rgba(12,59,34,0.5)]">
              {getInitials(user?.name || "GP")}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#111815]">{user?.name}</h2>
              {user?.is_demo && <Badge tone="info">Demo Account</Badge>}
            </div>
            <p className="mt-0.5 text-sm text-[#4A5852]">{user?.email}</p>
            <p className="mt-1 text-xs text-[#64746D]">
              Member since {formatDate(user?.created_at)}
            </p>
          </div>
        </div>

        {editing ? (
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-bio" className="block text-sm font-medium text-[#111815]">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#D8E0DC] bg-white px-3.5 py-2.5 text-sm text-[#111815] focus:border-[#19633B] focus:outline-none focus:ring-2 focus:ring-[#19633B]/20"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save profile
              </Button>
            </div>
          </form>
        ) : (
          <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl gp-tile-soft p-4">
              <dt className="text-xs text-[#64746D]">Country</dt>
              <dd className="mt-1 text-sm font-semibold text-[#111815]">
                {user?.country || "—"}
              </dd>
            </div>
            <div className="rounded-2xl gp-tile-soft p-4">
              <dt className="text-xs text-[#64746D]">City</dt>
              <dd className="mt-1 text-sm font-semibold text-[#111815]">{user?.city || "—"}</dd>
            </div>
            <div className="rounded-2xl gp-tile-soft p-4">
              <dt className="text-xs text-[#64746D]">Phone</dt>
              <dd className="mt-1 text-sm font-semibold text-[#111815]">{user?.phone || "—"}</dd>
            </div>
            <div className="rounded-2xl gp-tile-soft p-4 sm:col-span-2">
              <dt className="text-xs text-[#64746D]">About</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#4A5852]">
                {user?.bio || "No bio added yet."}
              </dd>
            </div>
          </dl>
        )}
      </Card>
    </div>
  );
}
