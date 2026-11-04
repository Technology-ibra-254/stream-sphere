import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: number | "sm" | "md" | "lg" | "xl";
  className?: string;
  text?: string;
  variant?: "primary" | "white" | "muted";
  center?: boolean;
}

const sizeMap: Record<string, number> = {
  sm: 16,
  md: 24,
  lg: 32,
  xl: 48,
};

export const LoadingSpinner = ({
  size = "md",
  className,
  text,
  variant = "primary",
  center = false,
}: LoadingSpinnerProps) => {
  const px = typeof size === "number" ? size : sizeMap[size] ?? 24;
  const stroke = Math.max(2, Math.round(px * 0.14));
  const radius = (px - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const arc = circumference * 0.75;

  const colorClass =
    variant === "white"
      ? "text-white"
      : variant === "muted"
      ? "text-muted-foreground"
      : "text-primary";

  const spinner = (
    <div
      className={cn(
        "inline-flex flex-col items-center justify-center gap-2",
        colorClass,
        className
      )}
      role="status"
      aria-label="Loading"
    >
      <svg
        width={px}
        height={px}
        viewBox={`0 0 ${px} ${px}`}
        fill="none"
        className="animate-spin"
        style={{ animationDuration: "0.45s" }}
      >
        <defs>
          <linearGradient id="spinner-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="1" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <circle
          cx={px / 2}
          cy={px / 2}
          r={radius}
          stroke="currentColor"
          strokeOpacity={0.18}
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        <circle
          cx={px / 2}
          cy={px / 2}
          r={radius}
          stroke="url(#spinner-gradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${arc} ${circumference - arc}`}
          strokeDashoffset={0}
          transform={`rotate(-90 ${px / 2} ${px / 2})`}
        />
      </svg>
      {text && (
        <span className="text-xs font-bold tracking-widest uppercase text-muted-foreground">
          {text}
        </span>
      )}
    </div>
  );

  if (center) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
