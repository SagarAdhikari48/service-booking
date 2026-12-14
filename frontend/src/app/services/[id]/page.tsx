"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Field";
import { PageSpinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAsync } from "@/hooks/useAsync";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatDateTime, formatDuration, formatPrice, toIsoDateTime, todayLocal } from "@/lib/format";
import type { Booking } from "@/lib/types";

const schema = z
  .object({
    date: z.string().min(1, "Choose a date"),
    time: z.string().min(1, "Choose a time"),
    contact_phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{7,30}$/, "Enter a valid phone number (digits, +, -, spaces)"),
    address: z.string().trim().max(255, "At most 255 characters"),
    notes: z.string().trim().max(2000, "At most 2000 characters"),
  })
  .refine((v) => !v.date || !v.time || new Date(`${v.date}T${v.time}:00`) > new Date(), {
    message: "Choose a time in the future",
    path: ["time"],
  });

type BookingValues = z.infer<typeof schema>;

// Only customers can book: the guard wraps the real form
export default function BookServicePage() {
  return (
    <ProtectedRoute roles={["CUSTOMER"]}>
      <BookingForm />
    </ProtectedRoute>
  );
}

function BookingForm() {
  const { id } = useParams<{ id: string }>();
  const serviceId = Number(id);
  const service = useAsync(
    () => (Number.isInteger(serviceId) && serviceId > 0 ? api.services.get(serviceId) : Promise.reject(new Error("Service not found"))),
    [serviceId],
  );
  const [created, setCreated] = useState<Booking | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingValues>({
    resolver: zodResolver(schema),
    defaultValues: { date: "", time: "", contact_phone: "", address: "", notes: "" },
  });

  async function onSubmit(values: BookingValues) {
    setServerError(null);
    try {
      const booking = await api.bookings.create({
        service_id: serviceId,
        scheduled_at: toIsoDateTime(values.date, values.time), // local time -> UTC ISO string
        contact_phone: values.contact_phone,
        address: values.address,
        notes: values.notes,
      });
      setCreated(booking);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("time", { message: err.message }); // "This time slot is already booked..."
      } else if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const fields = err.fieldErrors;
        if (fields.scheduled_at) setError("time", { message: fields.scheduled_at });
        if (fields.contact_phone) setError("contact_phone", { message: fields.contact_phone });
        if (!fields.scheduled_at && !fields.contact_phone) setServerError(err.message);
      } else {
        setServerError(errorMessage(err));
      }
    }
  }

  if (service.loading) return <PageSpinner />;
  if (service.error || !service.data) {
    return (
      <div className="space-y-4">
        <Alert>{service.error ?? "Service not found"}</Alert>
        <Link href="/services" className="text-sm font-medium text-brand-600 hover:underline">
          ← Back to services
        </Link>
      </div>
    );
  }

  const s = service.data;

  // ---- Success screen ----
  if (created) {
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">✓</div>
        <h1 className="text-2xl font-bold">Booking received!</h1>
        <p className="text-slate-600">
          {created.service.name} on <strong>{formatDateTime(created.scheduled_at)}</strong>
        </p>
        <div>
          <StatusBadge status={created.status} />
        </div>
        <p className="text-sm text-slate-500">We&apos;ll confirm your booking shortly. You can track it in My bookings.</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/bookings" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            View my bookings
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setCreated(null);
              reset();
            }}
          >
            Book another time
          </Button>
        </div>
      </Card>
    );
  }

  // ---- Form ----
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={`/services/${s.id}`} className="text-sm font-medium text-brand-600 hover:underline">
        ← Back to service
      </Link>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">You are booking</p>
          <p className="text-lg font-semibold">{s.name}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold">{formatPrice(s.price)}</p>
          <p className="text-sm text-slate-500">{formatDuration(s.duration_minutes)}</p>
        </div>
      </Card>

      <Card className="p-6">
        <h1 className="text-xl font-bold">Booking details</h1>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          {serverError && <Alert>{serverError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Date" type="date" min={todayLocal()} error={errors.date?.message} {...register("date")} />
            <Input label="Time" type="time" step={900} error={errors.time?.message} {...register("time")} />
          </div>
          <Input
            label="Contact phone"
            type="tel"
            autoComplete="tel"
            placeholder="+977 98XXXXXXXX"
            error={errors.contact_phone?.message}
            {...register("contact_phone")}
          />
          <Input
            label="Address"
            autoComplete="street-address"
            placeholder="Where should we come?"
            error={errors.address?.message}
            {...register("address")}
          />
          <Textarea
            label="Notes (optional)"
            placeholder="Anything we should know? e.g. gate code, parking"
            error={errors.notes?.message}
            {...register("notes")}
          />
          <Button type="submit" loading={isSubmitting} className="w-full">
            Confirm booking · {formatPrice(s.price)}
          </Button>
        </form>
      </Card>
    </div>
  );
}