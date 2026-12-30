import {
  Activity,
  Flame,
  HelpCircle,
  History,
  LayoutGrid,
  LogOut,
  Settings,
  User,
  X,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { BrandLogo } from "../common/BrandLogo";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const menuItems = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutGrid },
  { label: "Monitoring", to: "/monitoring", icon: Activity },
  { label: "Control", to: "/control", icon: Flame },
  { label: "History", to: "/history", icon: History },
  { label: "Settings", to: "/settings", icon: Settings },
];

const generalItems = [
  { label: "Profile", to: "/profile", icon: User },
  { label: "Help", to: "/help", icon: HelpCircle },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    onNavigate?.();
    navigate("/login", { replace: true });
  };

  const renderLink = (item: (typeof menuItems)[number]) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onNavigate}
        className={({ isActive }) =>
          `group relative mx-3 flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35 ${
            isActive
              ? "bg-gradient-to-r from-[#E6F4EC] to-[#F5FBF8] font-semibold text-[#0C3B22] shadow-[0_6px_16px_-10px_rgba(12,59,34,0.28)]"
              : "text-[#64746D] hover:bg-[#F3F8F5] hover:text-[#125230]"
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute -left-3 top-1.5 bottom-1.5 w-1.5 rounded-r-full bg-gradient-to-b from-[#289E5D] via-[#156239] to-[#0C3B22] shadow-[0_0_12px_rgba(25,135,84,0.4)]"
              />
            )}
            <Icon
              className={`h-[18px] w-[18px] transition-colors ${
                isActive ? "text-[#156239]" : "text-[#64746D] group-hover:text-[#125230]"
              }`}
            />
            <span>{item.label}</span>
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-[2rem] gp-tile py-6">
      <div>
        <div className="mb-8 px-6">
          <NavLink
            to="/dashboard"
            onClick={onNavigate}
            className="inline-block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
          >
            <BrandLogo variant="light" size="md" />
          </NavLink>
        </div>

        <div className="space-y-6">
          <div>
            <p className="mb-2.5 px-7 text-[11px] font-semibold uppercase tracking-wider text-[#64746D]">
              Menu
            </p>
            <nav className="space-y-1">{menuItems.map(renderLink)}</nav>
          </div>

          <div>
            <p className="mb-2.5 px-7 text-[11px] font-semibold uppercase tracking-wider text-[#64746D]">
              General
            </p>
            <nav className="space-y-1">
              {generalItems.map(renderLink)}
              <button
                type="button"
                onClick={handleLogout}
                className="group mx-3 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-[#64746D] transition-all duration-150 hover:bg-[#FDF2F3] hover:text-[#B02A37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B02A37]/30 cursor-pointer"
              >
                <LogOut className="h-[18px] w-[18px] text-[#64746D] transition-colors group-hover:text-[#B02A37]" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </div>
      </div>

      {/* Donezo-inspired lush gradient bottom tile */}
      <div className="mx-5 mt-8 rounded-2xl gp-gradient-card p-4 text-white shadow-[0_14px_30px_-10px_rgba(12,59,34,0.52)]">
        <p className="text-xs font-semibold tracking-wide text-[#B7F0CF]">Hybrid AI v2.0</p>
        <p className="mt-1 text-xs leading-relaxed text-white/85">
          Calibrated ML + VPD + per-plant safety guardrail.
        </p>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <aside className="hidden lg:block lg:w-[248px] lg:shrink-0">
        <div className="sticky top-5 h-[calc(100vh-2.5rem)]">
          <SidebarContent />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#051E11]/45 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[272px] p-3">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="absolute right-6 top-6 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF2F0] text-[#111815] shadow-sm cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={onCloseMobile} />
          </div>
        </div>
      )}
    </>
  );
}
