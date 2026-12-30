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
      ? "bg-[#3B1217]/80 border-[#B02A37]/60 text-[#FECACA]"
      : "bg-[#F8D7DA] border-[#F1AEB5] text-[#842029]";

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${styles}`}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="flex-1 leading-snug">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 font-semibold underline hover:opacity-80 cursor-pointer"
        >
          Retry
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
