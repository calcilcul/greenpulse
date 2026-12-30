import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "outline" | "secondary" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "gp-btn-gradient text-white",
  outline:
    "bg-white text-[#134E2E] shadow-[0_8px_20px_-8px_rgba(12,59,34,0.22),0_2px_6px_-2px_rgba(12,59,34,0.08)] hover:bg-[#EEF7F2] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(12,59,34,0.26)]",
  secondary:
    "bg-[#EAF1ED] text-[#111815] shadow-[0_4px_12px_-6px_rgba(12,59,34,0.12)] hover:bg-[#DCE7E0]",
  danger:
    "bg-gradient-to-br from-[#B02A37] to-[#D13B49] text-white shadow-[0_10px_20px_-8px_rgba(176,42,55,0.5)] hover:brightness-105",
  ghost:
    "bg-transparent text-[#4A5852] hover:bg-[#E7F0EB] hover:text-[#111815]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3.5 py-1.5 text-xs gap-1.5",
  md: "px-5 py-2.5 text-sm gap-2",
  lg: "px-6 py-3 text-sm gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center rounded-full font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#19633B]/45 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-150 ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
}
