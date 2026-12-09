import type { ReactNode } from "react";

const STYLES = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-green-200 bg-green-50 text-green-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
};

interface Props {
  type?: keyof typeof STYLES;
  children: ReactNode;
  onRetry?: () => void;
}

export function Alert({ type = "error", children, onRetry }: Props) {
  return (
    <div role="alert" className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${STYLES[type]}`}>
      <span>{children}</span>
      {onRetry && (
        <button onClick={onRetry} className="shrink-0 font-medium underline">
          Try again
        </button>
      )}
    </div>
  );
}