"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { PageHeader } from "@/components/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { STATUS_ACTION_LABELS } from "@/lib/bookings";
import { formatDateTime, formatPrice, formatStatus } from "@/lib/format";
import { BOOKING_STATUSES, type Booking, type BookingStatus } from "@/lib/types";

// useSearchParams() must sit inside a <Suspense> boundary in the App Router
export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <AdminBookings />
    </Suspense>
  );
}

const EMPTY_FILTERS = { status: "", dateFrom: "", dateTo: "", sort: "scheduled_at:desc" };

function AdminBookings() {
  const searchParams = useSearchParams();
  // The dashboard links here with ?status=PENDING etc.
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, status: searchParams.get("status") ?? "" });
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [sortBy, order] = filters.sort.split(":");
  const { data, loading, error, reload } = useAsync(
    () =>
      api.admin.bookings({
        status_filter: filters.status,
        date_from: filters.dateFrom,
        date_to: filters.dateTo,
        sort_by: sortBy,
        order,
        page,
        size: 10,
      }),
    [filters, page],
  );

  function update(field: keyof typeof EMPTY_FILTERS, value: string) {
    setFilters((f) => ({ ...f, [field]: value }));
    setPage(1);
  }

  async function changeStatus(b: Booking, status: BookingStatus) {
    if (!window.confirm(`${STATUS_ACTION_LABELS[status]} — booking #${b.id} (${b.service.name})?`)) return;
    setBusyId(b.id);
    setMessage(null);
    try {
      const updated = await api.admin.updateStatus(b.id, status);
      setMessage({ type: "success", text: `Booking #${b.id} is now ${formatStatus(updated.status)}.` });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  const hasFilters = filters.status || filters.dateFrom || filters.dateTo;

  return (
    <div>
      <PageHeader title="Manage bookings" description="All customer bookings. Filter, review and move them through their lifecycle." />

      <div className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Select label="Status" value={filters.status} onChange={(e) => update("status", e.target.value)}>
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {formatStatus(s)}
            </option>
          ))}
        </Select>
        <Input label="From date" type="date" value={filters.dateFrom} onChange={(e) => update("dateFrom", e.target.value)} />
        <Input label="To date" type="date" value={filters.dateTo} onChange={(e) => update("dateTo", e.target.value)} />
        <Select label="Sort by" value={filters.sort} onChange={(e) => update("sort", e.target.value)}>
          <option value="scheduled_at:desc">Appointment: latest first</option>
          <option value="scheduled_at:asc">Appointment: earliest first</option>
          <option value="created_at:desc">Booked: newest first</option>
          <option value="status:asc">Status</option>
        </Select>
        <div className="flex items-end">
          <Button variant="secondary" className="w-full" disabled={!hasFilters} onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}>
            Clear filters
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {message && <Alert type={message.type}>{message.text}</Alert>}
        {error && <Alert onRetry={reload}>{error}</Alert>}
        {loading && !data && <PageSpinner />}

        {data &&
          (data.items.length === 0 ? (
            <EmptyState title="No bookings found" description={hasFilters ? "Try changing or clearing the filters." : undefined} />
          ) : (
            <div className={loading ? "opacity-60 transition" : "transition"}>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Service</th>
                      <th className="px-4 py-3">Appointment</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((b) => (
                      <tr key={b.id}>
                        <td className="px-4 py-3">
                          <Link href={`/admin/bookings/${b.id}`} className="font-medium text-brand-600 hover:underline">
                            #{b.id}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{b.customer.full_name}</p>
                          <p className="text-xs text-slate-500">{b.customer.email}</p>
                        </td>
                        <td className="px-4 py-3">{b.service.name}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(b.scheduled_at)}</td>
                        <td className="px-4 py-3">{formatPrice(b.price_at_booking)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3">
                          {b.allowed_next_statuses.length === 0 ? (
                            <span className="text-xs text-slate-400">No actions</span>
                          ) : (
                            <select
                              aria-label={`Change status of booking ${b.id}`}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm disabled:opacity-50"
                              value=""
                              disabled={busyId === b.id}
                              onChange={(e) => changeStatus(b, e.target.value as BookingStatus)}
                            >
                              <option value="" disabled>
                                {busyId === b.id ? "Updating…" : "Change status…"}
                              </option>
                              {b.allowed_next_statuses.map((s) => (
                                <option key={s} value={s}>
                                  {STATUS_ACTION_LABELS[s]}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
            </div>
          ))}
      </div>
    </div>
  );
}