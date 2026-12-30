import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);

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
    </div>
  );
}
