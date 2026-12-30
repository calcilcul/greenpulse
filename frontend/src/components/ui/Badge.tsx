import type { ReactNode } from "react";

export type BadgeTone = "healthy" | "warning" | "danger" | "info" | "neutral";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  healthy: "bg-[#D1E7DD] text-[#0F5132] border-[#A3CFBB]",
  warning: "bg-[#FFF3CD] text-[#8A4B08] border-[#FFE69C]",
  danger: "bg-[#F8D7DA] text-[#842029] border-[#F1AEB5]",
  info: "bg-[#D1ECF1] text-[#0C5460] border-[#BEE5EB]",
  neutral: "bg-[#EEF2F0] text-[#4A5852] border-[#D8E0DC]",
};

export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
