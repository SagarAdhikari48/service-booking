"use client";

import Link from "next/link";

import { ServiceCard } from "@/components/ServiceCard";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api, homeFor } from "@/lib/api";

export default function HomePage() {
  const { user } = useAuth();
  const featured = useAsync(() => api.services.list({ size: 3 }), []);

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-brand-600 px-6 py-14 text-center text-white sm:px-12">
        <h1 className="text-3xl font-bold sm:text-4xl">Home services, booked in minutes</h1>
        <p className="mx-auto mt-3 max-w-xl text-brand-100">
          Cleaning, repairs, salon and more. Pick a service, choose a time, and we take care of the rest.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/services" className="rounded-lg bg-white px-5 py-2.5 font-medium text-brand-700 hover:bg-brand-50">
            Browse services
          </Link>
          <Link
            href={user ? homeFor(user.role) : "/register"}
            className="rounded-lg border border-white/40 px-5 py-2.5 font-medium hover:bg-white/10"
          >
            {user ? "Go to dashboard" : "Create an account"}
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Popular services</h2>
        {featured.loading && <PageSpinner />}
        {featured.data && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.data.items.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}