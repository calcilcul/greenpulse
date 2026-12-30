import { Bell, ChevronRight, Menu, Sprout } from "lucide-react";
import { Link } from "react-router-dom";
import { useActivePlant } from "../../hooks/useActivePlant";
import { useAuth } from "../../hooks/useAuth";
import { getInitials } from "../../utils/format";

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { user } = useAuth();
  const { activePlant, unreadCount, switchNonce } = useActivePlant();
  const latest = activePlant?.latest_reading ?? null;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-[1.75rem] gp-tile px-4 py-3 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full gp-tile-soft text-[#111815] hover:bg-[#E7F3EC] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {activePlant ? (
          <Link
            key={`${activePlant.id}-${switchNonce}`}
            to="/plants"
            title="Switch active plant"
            className={`relative group inline-flex max-w-full items-center gap-3 rounded-full gp-tile-soft py-1.5 pl-1.5 pr-3.5 transition hover:-translate-y-0.5 hover:bg-[#E7F3EC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35 ${
              switchNonce > 0 ? "gp-plant-pop gp-shimmer-once gp-glow-flash" : ""
            }`}
          >
            {activePlant.photo_url ? (
              <img
                src={activePlant.photo_url}
                alt={activePlant.name}
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-[0_6px_14px_-6px_rgba(12,59,34,0.4)]"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gp-gradient-emerald text-white shadow-[0_6px_14px_-6px_rgba(12,59,34,0.45)]">
                <Sprout className="h-4 w-4" />
              </span>
            )}

            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 leading-tight">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64746D]">
                  Active Plant
                </p>
                <p className="max-w-[150px] truncate text-sm font-bold text-[#111815] sm:max-w-[200px]">
                  {activePlant.name}
                </p>
              </div>

              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  latest?.need_water
                    ? "bg-[#D97706] shadow-[0_0_8px_rgba(217,119,6,0.7)]"
                    : "bg-[#198754] shadow-[0_0_8px_rgba(25,135,84,0.7)]"
                }`}
              />

              {latest && (
                <span className="hidden rounded-full bg-white px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#0C3B22] shadow-[0_4px_10px_-6px_rgba(12,59,34,0.28)] sm:inline-block">
                  {latest.soil_moisture_pct.toFixed(0)}%
                </span>
              )}

              <ChevronRight className="h-4 w-4 shrink-0 text-[#64746D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#125230]" />
            </div>
          </Link>
        ) : (
          <Link
            to="/plants"
            className="inline-flex items-center gap-2 rounded-full gp-tile-soft px-4 py-2 text-xs font-semibold text-[#156239] transition hover:bg-[#E7F3EC]"
          >
            <Sprout className="h-4 w-4" />
            Pick a plant
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <Link
          to="/notifications"
          title="Notifications"
          aria-label={`Open notifications (${unreadCount} unread)`}
          className="relative flex h-10 w-10 items-center justify-center rounded-full gp-tile-soft text-[#4A5852] transition hover:-translate-y-0.5 hover:bg-[#E7F3EC] hover:text-[#125230] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#C92A38] to-[#E34D5B] px-1 text-[10px] font-bold text-white shadow-[0_4px_10px_-2px_rgba(176,42,55,0.6)]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition hover:bg-[#F3F8F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
        >
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="h-9 w-9 rounded-full object-cover shadow-[0_6px_14px_-6px_rgba(12,59,34,0.35)]"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full gp-gradient-emerald text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(12,59,34,0.5)]">
              {getInitials(user?.name || "GP")}
            </div>
          )}
          <div className="hidden text-left sm:block">
            <p className="max-w-[140px] truncate text-sm font-semibold leading-tight text-[#111815]">
              {user?.name || "User"}
            </p>
            <p className="max-w-[140px] truncate text-xs leading-tight text-[#64746D]">
              {user?.is_demo ? "Demo Account" : user?.email}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
