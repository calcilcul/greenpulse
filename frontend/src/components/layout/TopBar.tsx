import { Bell, Clock, Menu, Search } from "lucide-react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useActivePlant } from "../../hooks/useActivePlant";
import { useAuth } from "../../hooks/useAuth";
import { getInitials } from "../../utils/format";

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { user } = useAuth();
  const { unreadCount, searchQuery, setSearchQuery } = useActivePlant();
  const navigate = useNavigate();

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigate("/plants");
  };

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

        <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746D]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plants..."
            className="w-full rounded-full gp-tile-soft py-2.5 pl-10 pr-4 text-sm text-[#111815] placeholder:text-[#64746D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#19633B]/25 transition"
          />
        </form>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <Link
          to="/history"
          title="Reading History"
          aria-label="Open reading history"
          className="flex h-10 w-10 items-center justify-center rounded-full gp-tile-soft text-[#4A5852] transition hover:-translate-y-0.5 hover:bg-[#E7F3EC] hover:text-[#125230] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/35"
        >
          <Clock className="h-[18px] w-[18px]" />
        </Link>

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
