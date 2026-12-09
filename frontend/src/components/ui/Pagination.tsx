import { Button } from "./Button";

interface Props {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pages, total, onChange }: Props) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-4 pt-4 text-sm text-slate-600">
      <span>
        Page {page} of {pages} · {total} results
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}