import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  variant?: "light" | "darkPill";
  rightSlot?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, variant = "light", rightSlot, className = "", id, ...props },
  ref
) {
  const inputId = id || props.name;
  const baseClass =
    variant === "darkPill"
      ? "w-full rounded-full border border-white/60 bg-transparent px-5 py-3.5 text-sm text-white placeholder:text-white/65 focus:border-[#28A965] focus:outline-none focus:ring-2 focus:ring-[#28A965]/40 transition"
      : "w-full rounded-xl border border-[#D8E0DC] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder:text-[#64746D] focus:border-[#19633B] focus:outline-none focus:ring-2 focus:ring-[#19633B]/20 transition";

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className={`block text-sm font-medium ${
            variant === "darkPill" ? "text-white/85 pl-2" : "text-[#111815]"
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          className={`${baseClass} ${rightSlot ? "pr-12" : ""} ${
            error ? "border-[#B02A37] focus:border-[#B02A37] focus:ring-[#B02A37]/25" : ""
          } ${className}`}
          {...props}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightSlot}</div>
        )}
      </div>
      {error && (
        <p className={`text-xs ${variant === "darkPill" ? "text-[#FCA5A5] pl-2" : "text-[#B02A37]"}`}>
          {error}
        </p>
      )}
      {!error && hint && (
        <p className={`text-xs ${variant === "darkPill" ? "text-white/60 pl-2" : "text-[#64746D]"}`}>
          {hint}
        </p>
      )}
    </div>
  );
});
