interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}

export function BrandLogo({ variant = "light", size = "md" }: BrandLogoProps) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 40 : 32;
  const textClass =
    size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-[22px]";
  const isDark = variant === "dark";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M32 6C32 6 12 27.2 12 40.5C12 51.27 20.95 58 32 58C43.05 58 52 51.27 52 40.5C52 27.2 32 6 32 6Z"
          stroke={isDark ? "#1E8E52" : "#134E2E"}
          strokeWidth="3.5"
          fill={isDark ? "rgba(25, 99, 59, 0.16)" : "#EEF7F2"}
        />
        <path
          d="M17 40H23.5L27 30.5L32.5 47L36.5 35.5L39.5 40H47"
          stroke={isDark ? "#28A965" : "#134E2E"}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-semibold tracking-tight ${textClass} ${
          isDark ? "text-white" : "text-[#111815]"
        }`}
      >
        greenpulse
      </span>
    </div>
  );
}
