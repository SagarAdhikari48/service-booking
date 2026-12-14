"use client";

import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { canCustomerCancel } from "@/lib/bookings";
import { formatDateTime, formatDuration, formatPrice, formatStatus } from "@/lib/format";
import { BOOKING_STATUSES, type Booking } from "@/lib/types";

export default function MyBookingsPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { data, loading, error, reload } = useAsync(
    () => api.bookings.mine({ status_filter: status, page, size: 10, sort_by: "scheduled_at", order: "desc" }),
    [status, page],
  );

  async function handleCancel(booking: Booking) {
    const ok = window.confirm(
      `Cancel your ${booking.service.name} booking on ${formatDateTime(booking.scheduled_at)}?`,
    );
    if (!ok) return;

    setCancellingId(booking.id);
    setMessage(null);
    try {
      await api.bookings.cancel(booking.id);
      setMessage({ type: "success", text: "Booking cancelled." });
      reload(); // fetch the list again so the status updates
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="My bookings"
        description="All your bookings, latest appointment first."
        action={
          <div className="w-48">
            <Select
              label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {formatStatus(s)}
                </option>
              ))}
            </Select>
          </div>
        }
      />

      <div className="space-y-4">
        {message && <Alert type={message.type}>{message.text}</Alert>}
        {error && <Alert onRetry={reload}>{error}</Alert>}
        {loading && !data && <PageSpinner />}

        {data &&
          (data.items.length === 0 ? (
            <EmptyState
              title={status ? `No ${formatStatus(status).toLowerCase()} bookings` : "You have no bookings yet"}
              description={status ? "Try another status filter." : "Book your first service in a few clicks."}
              action={
                <Link href="/services" className="text-sm font-medium text-brand-600 hover:underline">
                  Browse services
                </Link>
              }
            />
          ) : (
            <div className={loading ? "space-y-3 opacity-60 transition" : "space-y-3 transition"}>
              {data.items.map((b) => (
                <BookingItem
                  key={b.id}
                  booking={b}
                  cancelling={cancellingId === b.id}
                  onCancel={() => handleCancel(b)}
                />
              ))}
              <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
            </div>
          ))}
      </div>
    </div>
  );
}

interface ItemProps {
  booking: Booking;
  cancelling: boolean;
  onCancel: () => void;
}

function BookingItem({ booking: b, cancelling, onCancel }: ItemProps) {
  return (
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{b.service.name}</h3>
          <StatusBadge status={b.status} />
        </div>
        <p className="text-sm text-slate-700">
          {formatDateTime(b.scheduled_at)} · {formatDuration(b.service.duration_minutes)}
        </p>
        {b.address && <p className="text-sm text-slate-500">📍 {b.address}</p>}
        {b.notes && <p className="text-sm text-slate-500">📝 {b.notes}</p>}
        <p className="text-xs text-slate-400">
          Booking #{b.id} · booked {formatDateTime(b.created_at)}
          {b.cancelled_at && ` · cancelled ${formatDateTime(b.cancelled_at)}`}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
        <p className="font-semibold">{formatPrice(b.price_at_booking)}</p>
        {canCustomerCancel(b) && (
          <Button variant="danger" size="sm" loading={cancelling} onClick={onCancel}>
            Cancel booking
          </Button>
        )}
      </div>
    </Card>
  );
}