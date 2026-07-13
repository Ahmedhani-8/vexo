export function Spinner(): JSX.Element {
  return (
    <div className="inline-flex items-center gap-2 text-sm text-ink-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-300 border-t-brand-500" />
      <span>Loading...</span>
    </div>
  );
}
