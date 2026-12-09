export function Spinner({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

/** Centered spinner for whole-page loading states. */
export function PageSpinner() {
  return (
    <div className="flex justify-center py-20 text-brand-600">
      <Spinner className="h-8 w-8" />
    </div>
  );
}