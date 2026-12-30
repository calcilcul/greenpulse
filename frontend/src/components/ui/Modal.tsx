import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, title, description, onClose, children, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gp-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#041A0E]/50 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg rounded-[2rem] bg-white p-6 shadow-[0_30px_70px_-20px_rgba(4,26,14,0.45)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="gp-modal-title" className="text-lg font-bold text-[#111815]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#4A5852]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full gp-tile-soft text-[#4A5852] hover:bg-[#E7F3EC] hover:text-[#111815] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">{children}</div>

        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2.5">{footer}</div>}
      </div>
    </div>
  );
}
