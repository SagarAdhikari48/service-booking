"use client";

// TEMPORARY test page for Step 15 – replaced in Step 16.
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Field";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api, errorMessage } from "@/lib/api";
import { formatDuration, formatPrice } from "@/lib/format";
import { BOOKING_STATUSES } from "@/lib/types";

export default function Home() {
  const { user, loading, login, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const services = useAsync(() => api.services.list({ size: 3 }), []);

  async function tryLogin(email: string, password: string) {
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (loading) return <PageSpinner />;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <h1 className="text-2xl font-bold text-brand-600">Step 15 test page</h1>

      <Card className="space-y-3">
        <h2 className="font-semibold">1. Auth</h2>
        {user ? (
          <p>
            Logged in as <strong>{user.full_name}</strong> ({user.role}){" "}
            <Button size="sm" variant="secondary" onClick={logout}>Log out</Button>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => tryLogin("customer@example.com", "Customer@123")}>Log in as customer</Button>
            <Button onClick={() => tryLogin("admin@example.com", "Admin@123")}>Log in as admin</Button>
            <Button variant="danger" onClick={() => tryLogin("customer@example.com", "wrong-pass1")}>
              Wrong password
            </Button>
          </div>
        )}
        {error && <Alert>{error}</Alert>}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">2. API call with useAsync</h2>
        {services.loading && <PageSpinner />}
        {services.error && <Alert onRetry={services.reload}>{services.error}</Alert>}
        {services.data && (
          <ul className="list-disc pl-5 text-sm">
            {services.data.items.map((s) => (
              <li key={s.id}>
                {s.name} – {formatPrice(s.price)} – {formatDuration(s.duration_minutes)}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">3. Components</h2>
        <div className="flex flex-wrap gap-2">
          {BOOKING_STATUSES.map((s) => <StatusBadge key={s} status={s} />)}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
        </div>
        <Input label="Email" name="demo" placeholder="you@example.com" error="This is how an error looks" />
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Bookings" value={12} />
          <StatCard label="Revenue" value={formatPrice("45000")} />
        </div>
        <EmptyState title="No bookings yet" description="This is the empty state component." />
      </Card>
    </main>
  );
}