"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { formatDuration, formatPrice } from "@/lib/format";

export default function ServiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const serviceId = Number(id);
  const { user } = useAuth();
  const { data: service, loading, error } = useAsync(
    // "/services/abc" -> don't even call the API
    () => (Number.isInteger(serviceId) && serviceId > 0 ? api.services.get(serviceId) : Promise.reject(new Error("Service not found"))),
    [serviceId],
  );

  if (loading) return <PageSpinner />;
  if (error || !service) {
    return (
      <div className="space-y-4">
        <Alert>{error ?? "Service not found"}</Alert>
        <Link href="/services" className="text-sm font-medium text-brand-600 hover:underline">
          ← Back to services
        </Link>
      </div>
    );
  }

  const bookHref = `/services/${service.id}/book`;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/services" className="text-sm font-medium text-brand-600 hover:underline">
        ← All services
      </Link>
      <Card className="p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">{service.category}</span>
          {!service.is_active && (
            <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">Inactive</span>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-bold">{service.name}</h1>
        <p className="mt-4 whitespace-pre-line text-slate-600">{service.description || "No description provided."}</p>

        <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6">
          <div>
            <dt className="text-sm text-slate-500">Price</dt>
            <dd className="text-xl font-semibold">{formatPrice(service.price)}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Duration</dt>
            <dd className="text-xl font-semibold">{formatDuration(service.duration_minutes)}</dd>
          </div>
        </dl>

        <div className="mt-8">
          {!user && (
            <Link
              href={`/login?next=${encodeURIComponent(bookHref)}`}
              className="inline-block rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700"
            >
              Log in to book
            </Link>
          )}
          {user?.role === "CUSTOMER" && service.is_active && (
            <Link href={bookHref} className="inline-block rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700">
              Book this service
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <Alert type="info">
              Admins can&apos;t book services.{" "}
              <Link href="/admin/services" className="font-medium underline">
                Manage services
              </Link>
            </Alert>
          )}
        </div>
      </Card>
    </div>
  );
}