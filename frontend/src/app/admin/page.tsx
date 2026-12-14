"use client";

import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Card, StatCard } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { BOOKING_STATUSES } from "@/lib/types";

export default function AdminDashboardPage() {
  // Two independent requests, loaded in parallel
  const stats = useAsync(() => api.admin.stats(), []);
  const recent = useAsync(() => api.admin.bookings({ size: 5, sort_by: "created_at", order: "desc" }), []);

  return (
    <div>
      <PageHeader
        title="Admin dashboard"
        description="Overview of services, customers and bookings."
        action={
          <Link href="/admin/bookings" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Manage bookings
          </Link>
        }
      />

      {stats.error && <Alert onRetry={stats.reload}>{stats.error}</Alert>}
      {stats.loading && !stats.data && <PageSpinner />}

      {stats.data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total bookings" value={stats.data.total_bookings} />
            <StatCard label="Pending" value={stats.data.bookings_by_status.PENDING} />
            <StatCard label="Active services" value={`${stats.data.active_services} / ${stats.data.total_services}`} />
            <StatCard label="Users" value={stats.data.total_users} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="mb-4 font-semibold">Bookings by status</h2>
              <ul className="space-y-3">
                {BOOKING_STATUSES.map((status) => {
                  const count = stats.data!.bookings_by_status[status];
                  const total = stats.data!.total_bookings || 1; // avoid dividing by zero
                  return (
                    <li key={status}>
                      <Link
                        href={`/admin/bookings?status=${status}`}
                        className="mb-1 flex items-center justify-between text-sm hover:underline"
                      >
                        <StatusBadge status={status} />
                        <span className="font-medium">{count}</span>
                      </Link>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(count / total) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Latest bookings</h2>
                <Link href="/admin/bookings" className="text-sm font-medium text-brand-600 hover:underline">
                  View all
                </Link>
              </div>
              {recent.error && <Alert onRetry={recent.reload}>{recent.error}</Alert>}
              {recent.data &&
                (recent.data.items.length === 0 ? (
                  <EmptyState title="No bookings yet" />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {recent.data.items.map((b) => (
                      <li key={b.id}>
                        <Link href={`/admin/bookings/${b.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50">
                          <div>
                            <p className="font-medium">{b.service.name}</p>
                            <p className="text-sm text-slate-500">
                              {b.customer.full_name} · {formatDateTime(b.scheduled_at)}
                            </p>
                          </div>
                          <StatusBadge status={b.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ))}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}