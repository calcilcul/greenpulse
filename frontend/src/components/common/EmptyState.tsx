import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl gp-tile-soft px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gp-gradient-emerald text-white shadow-[0_10px_22px_-8px_rgba(12,59,34,0.45)]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#111815]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#4A5852]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
