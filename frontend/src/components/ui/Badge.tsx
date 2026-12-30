import type { ReactNode } from "react";

export type BadgeTone = "healthy" | "warning" | "danger" | "info" | "neutral";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  showDot?: boolean;
}

const toneClasses: Record<BadgeTone, string> = {
  healthy:
    "bg-gradient-to-br from-[#DDF5E8] to-[#C2EBDA] text-[#0D4F30] shadow-[0_6px_16px_-6px_rgba(21,98,57,0.42),inset_0_1px_0_rgba(255,255,255,0.85)]",
  warning:
    "bg-gradient-to-br from-[#FFF6D6] to-[#FDE6A4] text-[#7D4406] shadow-[0_6px_16px_-6px_rgba(217,119,6,0.38),inset_0_1px_0_rgba(255,255,255,0.85)]",
  danger:
    "bg-gradient-to-br from-[#FDE2E5] to-[#F8C4CA] text-[#842029] shadow-[0_6px_16px_-6px_rgba(176,42,55,0.38),inset_0_1px_0_rgba(255,255,255,0.85)]",
  info:
    "bg-gradient-to-br from-[#DCF2F6] to-[#BCE4EC] text-[#0C5460] shadow-[0_6px_16px_-6px_rgba(12,84,96,0.32),inset_0_1px_0_rgba(255,255,255,0.85)]",
  neutral:
    "bg-gradient-to-br from-[#F4F8F6] to-[#E5ECE8] text-[#4A5852] shadow-[0_5px_12px_-6px_rgba(12,59,34,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]",
};

const dotClasses: Record<BadgeTone, string> = {
  healthy: "bg-[#198754] shadow-[0_0_6px_rgba(25,135,84,0.65)]",
  warning: "bg-[#D97706] shadow-[0_0_6px_rgba(217,119,6,0.65)]",
  danger: "bg-[#C92A38] shadow-[0_0_6px_rgba(201,42,56,0.65)]",
  info: "bg-[#0E7490] shadow-[0_0_6px_rgba(14,116,144,0.55)]",
  neutral: "bg-[#64746D]",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
  showDot,
}: BadgeProps) {
  const renderDot = showDot ?? tone !== "neutral";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {renderDot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClasses[tone]}`} />}
      {children}
    </span>
  );
}
