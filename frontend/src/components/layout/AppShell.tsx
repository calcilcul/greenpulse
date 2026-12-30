import { Sprout, X } from "lucide-react";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useActivePlant } from "../../hooks/useActivePlant";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { switchNotice, dismissSwitchNotice } = useActivePlant();

  return (
    <div className="min-h-screen w-full bg-[#EDF2EF] p-3 sm:p-5">
      <div className="flex w-full gap-5">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <TopBar onOpenMobileMenu={() => setMobileOpen(true)} />

          <main className="min-h-[calc(100vh-7.25rem)] rounded-[2rem] bg-[#F6F9F7]/90 p-5 shadow-[0_18px_44px_-22px_rgba(12,59,34,0.14),inset_0_1px_0_rgba(255,255,255,0.8)] sm:p-7">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Floating Emerald Plant-Switch Toast */}
      {switchNotice && (
        <div
          key={switchNotice.nonce}
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 w-[min(22rem,calc(100vw-2rem))]"
        >
          <div className="relative overflow-hidden rounded-3xl gp-gradient-card gp-toast-in gp-shimmer-once gp-glow-flash flex items-center gap-3.5 p-3.5 pr-4 pb-4 text-white shadow-[0_24px_52px_-12px_rgba(9,43,24,0.72),inset_0_1px_0_rgba(255,255,255,0.25)]">
            {switchNotice.photoUrl ? (
              <img
                src={switchNotice.photoUrl}
                alt={switchNotice.plantName}
                className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-[0_8px_18px_-6px_rgba(0,0,0,0.45)]"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[#B7F0CF]">
                <Sprout className="h-6 w-6" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B7F0CF]">
                Switched active plant
              </p>
              <p className="truncate text-sm font-bold leading-snug text-white">
                {switchNotice.plantName}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/80">
                <span
                  className={`h-2 w-2 rounded-full ${
                    switchNotice.needWater
                      ? "bg-[#FBBF24] shadow-[0_0_8px_#FBBF24]"
                      : "bg-[#4ADE80] shadow-[0_0_8px_#4ADE80]"
                  }`}
                />
                {switchNotice.moisturePct !== null
                  ? `${switchNotice.moisturePct.toFixed(1)}% moisture • ${
                      switchNotice.needWater ? "Needs Water" : "Healthy"
                    }`
                  : "No reading yet"}
              </p>
            </div>

            <button
              type="button"
              onClick={dismissSwitchNotice}
              aria-label="Dismiss notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/12 text-white/80 transition hover:bg-white/25 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
              <div className="gp-toast-progress h-full w-full bg-[#6EE7B7]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
