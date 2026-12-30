import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLogo } from "../components/common/BrandLogo";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../hooks/useAuth";

export function SignUpPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040B07] text-white">
      <div className="grid min-h-screen w-full grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-stretch">
        {/* Left Sign Up Form */}
        <div className="mx-auto flex w-full max-w-md flex-col justify-center lg:col-span-7 lg:px-8">
          <div className="mb-8">
            <BrandLogo variant="dark" size="lg" />
            <p className="mt-4 text-sm text-white/65">
              Create your account to start tracking indoor plants with calibrated AI recommendations.
            </p>
          </div>

          {error && (
            <div className="mb-5">
              <ErrorBanner message={error} variant="dark" onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              variant="darkPill"
              type="text"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <Input
              variant="darkPill"
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              variant="darkPill"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="Create a password (min. 8 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded-full p-1.5 text-white/70 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <Input
              variant="darkPill"
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              required
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <div className="pt-2">
              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={submitting}
                className="py-3.5 text-sm font-semibold"
              >
                Create account
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-white/75">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-white underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        {/* Right Organic Notched Gradient Showcase Panel */}
        <div className="relative hidden overflow-hidden rounded-[2rem] gp-gradient-card p-10 text-white shadow-[0_30px_70px_-24px_rgba(31,131,76,0.42)] lg:col-span-5 lg:flex lg:min-h-[calc(100vh-5rem)] lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-1 -top-1 h-24 w-24 rounded-bl-[2.75rem] bg-[#040B07]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[92px] top-0 h-7 w-7 rounded-tr-3xl shadow-[10px_-10px_0_10px_#040B07]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-[92px] h-7 w-7 rounded-tr-3xl shadow-[10px_-10px_0_10px_#040B07]"
          />

          <div className="relative z-10 max-w-sm space-y-5 pt-6">
            <h2 className="text-4xl font-bold leading-[1.14] tracking-tight">
              Join Greenpulse today
            </h2>
            <p className="text-base leading-relaxed text-white/85">
              &ldquo;Create an account to monitor your plant&apos;s soil moisture, calibrate your
              sensors, and log every watering decision inside one clean workspace.&rdquo;
            </p>
            <p className="text-sm font-semibold text-[#B7F0CF]">Greenpulse Team</p>
          </div>

          <div className="relative z-10 overflow-hidden rounded-[1.75rem] bg-white p-6 text-[#111815] shadow-[0_22px_48px_-14px_rgba(4,11,7,0.45)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-1 h-14 w-14 rounded-bl-[1.75rem] bg-[#145B35]"
            />
            <h3 className="text-base font-bold text-[#111815]">Smart, Simple Plant Care</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4A5852]">
              Backed by PostgreSQL persistence, calibrated scikit-learn inference, VPD evaporation
              context, and optional ESP32 Wokwi live telemetry.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
