import { Eye, EyeOff, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "../components/common/BrandLogo";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../hooks/useAuth";

function AuthShowcasePanel({
  heading,
  quote,
  author,
  cardTitle,
  cardBody,
}: {
  heading: string;
  quote: string;
  author: string;
  cardTitle: string;
  cardBody: string;
}) {
  return (
    <div className="relative hidden w-full overflow-hidden rounded-[2rem] gp-gradient-card p-10 text-white shadow-[0_30px_70px_-24px_rgba(31,131,76,0.42)] lg:flex lg:flex-col lg:justify-between">
      {/* Smooth curved top-right organic corner cutout matching Figma */}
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

      <div className="relative z-10 max-w-sm space-y-6 pt-6">
        <h2 className="text-4xl font-bold leading-[1.14] tracking-tight">{heading}</h2>
        <div className="space-y-3">
          <span className="block font-serif text-5xl leading-none text-white/55">“</span>
          <p className="text-base leading-relaxed text-white/90">{quote}</p>
          <p className="text-sm font-semibold text-[#B7F0CF]">{author}</p>
        </div>
      </div>

      {/* Floating white highlight card with crisp 3D shadow and organic rounded cutout */}
      <div className="relative z-10 mt-10 overflow-hidden rounded-[1.75rem] bg-white p-6 text-[#111815] shadow-[0_22px_48px_-14px_rgba(4,11,7,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-1 -top-1 h-14 w-14 rounded-bl-[1.75rem] bg-[#145B35]"
        />
        <div className="mb-3.5 flex -space-x-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full gp-gradient-emerald text-[11px] font-bold text-white ring-2 ring-white">
            CM
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#156239] to-[#28A965] text-[11px] font-bold text-white ring-2 ring-white">
            AR
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#1F834C] to-[#52C486] text-[11px] font-bold text-white ring-2 ring-white">
            VS
          </span>
        </div>
        <h3 className="text-base font-bold text-[#111815]">{cardTitle}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4A5852]">{cardBody}</p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the backend API. Make sure FastAPI is running on port 8000."
      );
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040B07] text-white">
      <div className="grid min-h-screen w-full grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-stretch">
        {/* Left Auth Form */}
        <div className="mx-auto flex w-full max-w-md flex-col justify-center lg:col-span-7 lg:px-8">
          <div className="mb-10">
            <BrandLogo variant="dark" size="lg" />
            <p className="mt-4 text-sm text-white/65">
              Sign in to monitor soil moisture, microclimate VPD, and AI watering guidance.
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
              autoComplete="current-password"
              required
              placeholder="Enter your password"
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

            <div className="space-y-3 pt-2">
              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={submitting}
                disabled={demoLoading}
                className="py-3.5 text-sm font-semibold"
              >
                Sign in
              </Button>

              <button
                type="button"
                onClick={handleDemo}
                disabled={submitting || demoLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0A2617] via-[#0F3822] to-[#0A2617] px-6 py-3 text-sm font-medium text-[#A9E6C2] shadow-[0_8px_20px_-8px_rgba(31,131,76,0.45),inset_0_0_0_1px_rgba(40,169,101,0.5)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                {demoLoading ? "Loading demo workspace..." : "Try Demo Account (1-Click)"}
              </button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-white/75">
            Don&apos;t have an account?{" "}
            <Link to="/signup" className="font-semibold text-white underline-offset-4 hover:underline">
              Sign up
            </Link>
          </p>
        </div>

        {/* Right Organic Notched Gradient Showcase Panel */}
        <div className="lg:col-span-5 lg:flex lg:min-h-[calc(100vh-5rem)]">
          <AuthShowcasePanel
            heading="Hear from our happy users"
            quote="The plant list feature is comprehensive. Information on sensor conditions and plant health status makes me more aware of plant care."
            author="Camila Martínez"
            cardTitle="Smart, Simple Plant Care"
            cardBody="Monitor plants with calibrated ML predictions, VPD insights, and ESP32 IoT readiness. Greenpulse keeps them healthy — grow smarter!"
          />
        </div>
      </div>
    </div>
  );
}
