import Link from "next/link";

import { Card } from "@/components/ui/Card";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";

export function ServiceCard({ service }: { service: Service }) {
  return (
    <Card className="flex flex-col">
      <span className="w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
        {service.category}
      </span>
      <h3 className="mt-3 font-semibold">{service.name}</h3>
      <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500">{service.description || "No description"}</p>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="font-semibold">{formatPrice(service.price)}</p>
          <p className="text-xs text-slate-500">{formatDuration(service.duration_minutes)}</p>
        </div>
        <Link href={`/services/${service.id}`} className="text-sm font-medium text-brand-600 hover:underline">
          View details →
        </Link>
      </div>
    </Card>
  );
}