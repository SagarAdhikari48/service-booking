"use client";

import { useState } from "react";

import { PageHeader } from "@/components/PageHeader";
import { ServiceCard } from "@/components/ServiceCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";

const SORT_OPTIONS = [
  { value: "created_at:desc", label: "Newest" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "name:asc", label: "Name: A–Z" },
  { value: "duration_minutes:asc", label: "Shortest first" },
];

const EMPTY_FILTERS = { q: "", category: "", minPrice: "", maxPrice: "", sort: "created_at:desc" };

export default function ServicesPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  // Typing fires many changes; wait until the user pauses before calling the API
  const debounced = useDebounce(filters, 400);
  const [sortBy, order] = debounced.sort.split(":");

  const categories = useAsync(() => api.services.categories(), []);
  const services = useAsync(
    () =>
      api.services.list({
        q: debounced.q,
        category: debounced.category,
        min_price: debounced.minPrice,
        max_price: debounced.maxPrice,
        sort_by: sortBy,
        order,
        page,
        size: 9,
      }),
    [debounced, page],
  );

  function update(field: keyof typeof EMPTY_FILTERS, value: string) {
    setFilters((f) => ({ ...f, [field]: value }));
    setPage(1); // new filters -> back to the first page
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  return (
    <div>
      <PageHeader title="Services" description="Find the right service and book a time that suits you." />

      <div className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Input label="Search" placeholder="e.g. cleaning" value={filters.q} onChange={(e) => update("q", e.target.value)} />
        </div>
        <Select label="Category" value={filters.category} onChange={(e) => update("category", e.target.value)}>
          <option value="">All categories</option>
          {categories.data?.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Min price" type="number" min={0} value={filters.minPrice} onChange={(e) => update("minPrice", e.target.value)} />
          <Input label="Max price" type="number" min={0} value={filters.maxPrice} onChange={(e) => update("maxPrice", e.target.value)} />
        </div>
        <Select label="Sort by" value={filters.sort} onChange={(e) => update("sort", e.target.value)}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </div>

      {services.error && <Alert onRetry={services.reload}>{services.error}</Alert>}
      {services.loading && !services.data && <PageSpinner />}

      {services.data &&
        (services.data.items.length === 0 ? (
          <EmptyState
            title="No services match your filters"
            description="Try a different search or clear the filters."
            action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          // Keep showing old results (faded) while new ones load
          <div className={services.loading ? "opacity-60 transition" : "transition"}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.data.items.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
            <Pagination page={services.data.page} pages={services.data.pages} total={services.data.total} onChange={setPage} />
          </div>
        ))}
    </div>
  );
}