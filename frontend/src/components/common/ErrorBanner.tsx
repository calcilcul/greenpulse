import { AlertCircle, X } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
  onRetry?: () => void;
  variant?: "light" | "dark";
}

export function ErrorBanner({
  message,
  onDismiss,
  onRetry,
  variant = "light",
}: ErrorBannerProps) {
  const styles =
    variant === "dark"
      ? "bg-gradient-to-br from-[#4A171E]/90 to-[#2E0E13]/90 text-[#FECACA] shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,200,205,0.14)]"
      : "bg-gradient-to-br from-[#FFF1F2] to-[#FCE0E3] text-[#842029] shadow-[0_12px_28px_-12px_rgba(176,42,55,0.28),inset_0_1px_0_rgba(255,255,255,0.9)]";

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-3xl px-5 py-3.5 text-sm ${styles}`}
    >
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
          variant === "dark"
            ? "bg-[#B02A37]/40 text-[#FFD6DA]"
            : "bg-gradient-to-br from-[#C92A38] to-[#E34D5B] text-white shadow-[0_6px_14px_-6px_rgba(176,42,55,0.55)]"
        }`}
      >
        <AlertCircle className="h-4 w-4" />
      </span>
      <p className="flex-1 pt-0.5 leading-snug font-medium">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 pt-0.5 font-semibold underline hover:opacity-80 cursor-pointer"
        >
          Retry
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="shrink-0 pt-0.5 opacity-75 hover:opacity-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
