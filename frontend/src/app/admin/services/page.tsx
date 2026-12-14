"use client";

import { useState } from "react";

import { ServiceForm } from "@/components/admin/ServiceForm";
import { PageHeader } from "@/components/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { api, errorMessage } from "@/lib/api";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service, ServiceInput } from "@/lib/types";

// null = modal closed, "new" = create, Service = edit that service
type Editing = null | "new" | Service;

export default function AdminServicesPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Editing>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const q = useDebounce(search, 400);
  const { data, loading, error, reload } = useAsync(
    () => api.services.list({ q, page, size: 10, include_inactive: true, sort_by: "name", order: "asc" }),
    [q, page],
  );

  async function save(input: ServiceInput) {
    if (editing === "new") {
      const created = await api.services.create(input);
      setMessage({ type: "success", text: `Created "${created.name}".` });
    } else if (editing) {
      const updated = await api.services.update(editing.id, input);
      setMessage({ type: "success", text: `Saved "${updated.name}".` });
    }
    setEditing(null); // only reached if the request succeeded
    reload();
  }

  // Runs an action for one row, with a per-row spinner and a result message
  async function runRowAction(id: number, action: () => Promise<string>) {
    setBusyId(id);
    setMessage(null);
    try {
      setMessage({ type: "success", text: await action() });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  function toggleActive(s: Service) {
    runRowAction(s.id, async () => {
      await api.services.update(s.id, { is_active: !s.is_active });
      return `"${s.name}" is now ${s.is_active ? "inactive" : "active"}.`;
    });
  }

  function remove(s: Service) {
    if (!window.confirm(`Delete "${s.name}"? Services with bookings are deactivated instead.`)) return;
    runRowAction(s.id, async () => {
      const res = await api.services.remove(s.id); // "Service deleted" | "Service deactivated"
      return `${res.message}: "${s.name}".`;
    });
  }

  return (
    <div>
      <PageHeader
        title="Manage services"
        description="Create, edit, price and enable or disable services."
        action={<Button onClick={() => setEditing("new")}>+ New service</Button>}
      />

      <div className="mb-4 max-w-sm">
        <Input
          label="Search"
          placeholder="Name or description"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="space-y-4">
        {message && <Alert type={message.type}>{message.text}</Alert>}
        {error && <Alert onRetry={reload}>{error}</Alert>}
        {loading && !data && <PageSpinner />}

        {data &&
          (data.items.length === 0 ? (
            <EmptyState
              title={q ? "No services match your search" : "No services yet"}
              action={!q && <Button onClick={() => setEditing("new")}>Create the first service</Button>}
            />
          ) : (
            <div className={loading ? "opacity-60 transition" : "transition"}>
              {/* Wide tables scroll sideways on small screens instead of breaking the layout */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Service</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((s) => (
                      <tr key={s.id} className={s.is_active ? "" : "bg-slate-50 text-slate-500"}>
                        <td className="px-4 py-3 font-medium">{s.name}</td>
                        <td className="px-4 py-3">{s.category}</td>
                        <td className="px-4 py-3">{formatPrice(s.price)}</td>
                        <td className="px-4 py-3">{formatDuration(s.duration_minutes)}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              s.is_active ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {s.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" onClick={() => setEditing(s)}>
                              Edit
                            </Button>
                            <Button size="sm" variant="ghost" loading={busyId === s.id} onClick={() => toggleActive(s)}>
                              {s.is_active ? "Deactivate" : "Activate"}
                            </Button>
                            <Button size="sm" variant="ghostDanger" disabled={busyId === s.id} onClick={() => remove(s)}>
                              Delete
                            </Button>
                          </div>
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

      <Modal open={editing !== null} title={editing === "new" ? "New service" : "Edit service"} onClose={() => setEditing(null)}>
        {editing !== null && (
          <ServiceForm
            key={editing === "new" ? "new" : editing.id}
            initial={editing === "new" ? undefined : editing}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  );
}