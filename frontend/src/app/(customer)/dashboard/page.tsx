"use client";

import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Card, StatCard } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { isUpcoming } from "@/lib/bookings";
import { formatDateTime } from "@/lib/format";

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(
    () => api.bookings.mine({ size: 100, sort_by: "scheduled_at", order: "asc" }),
    [],
  );

  const bookings = data?.items ?? [];
  const upcoming = bookings.filter(isUpcoming);
  const count = (status: string) => bookings.filter((b) => b.status === status).length;

  return (
    <div>
      <PageHeader
        title={`Hello, ${user?.full_name.split(" ")[0]} 👋`}
        description="Here is an overview of your bookings."
        action={
          <Link href="/services" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Book a service
          </Link>
        }
      />

      {loading && !data && <PageSpinner />}
      {error && <Alert onRetry={reload}>{error}</Alert>}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total bookings" value={data.total} />
            <StatCard label="Upcoming" value={upcoming.length} />
            <StatCard label="Completed" value={count("COMPLETED")} />
            <StatCard label="Cancelled" value={count("CANCELLED")} />
          </div>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Upcoming bookings</h2>
              <Link href="/bookings" className="text-sm font-medium text-brand-600 hover:underline">
                View all
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <EmptyState
                title="No upcoming bookings"
                description="When you book a service it will show up here."
                action={<Link href="/services" className="text-sm font-medium text-brand-600 hover:underline">Browse services</Link>}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcoming.slice(0, 5).map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium">{b.service.name}</p>
                      <p className="text-sm text-slate-500">{formatDateTime(b.scheduled_at)}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}