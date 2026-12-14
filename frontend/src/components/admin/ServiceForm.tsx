"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { ApiError, errorMessage } from "@/lib/api";
import type { Service, ServiceInput } from "@/lib/types";

// Mirrors backend ServiceCreate: price >= 0 with 2 decimals, duration 1..1440 minutes
const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(150),
  category: z.string().trim().min(2, "At least 2 characters").max(80),
  description: z.string().trim().max(5000),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter a price like 1500 or 1500.50"),
  duration_minutes: z
    .number({ error: "Enter the duration in minutes" })
    .int("Whole minutes only")
    .min(1, "At least 1 minute")
    .max(1440, "At most 24 hours (1440 minutes)"),
  is_active: z.boolean(),
});

type ServiceValues = z.infer<typeof schema>;

interface Props {
  initial?: Service; // given = edit mode, missing = create mode
  onSave: (data: ServiceInput) => Promise<void>;
  onCancel: () => void;
}

export function ServiceForm({ initial, onSave, onCancel }: Props) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ServiceValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          name: initial.name,
          category: initial.category,
          description: initial.description,
          price: initial.price,
          duration_minutes: initial.duration_minutes,
          is_active: initial.is_active,
        }
      : { name: "", category: "", description: "", price: "", duration_minutes: 60, is_active: true },
  });

  async function onSubmit(values: ServiceValues) {
    setServerError(null);
    try {
      await onSave(values);
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          setError(field as keyof ServiceValues, { message });
        }
      } else {
        setServerError(errorMessage(err));
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && <Alert>{serverError}</Alert>}
      <Input label="Name" error={errors.name?.message} {...register("name")} />
      <Input label="Category" placeholder="e.g. Cleaning" error={errors.category?.message} {...register("category")} />
      <Textarea label="Description" error={errors.description?.message} {...register("description")} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Price (NPR)" inputMode="decimal" error={errors.price?.message} {...register("price")} />
        <Input
          label="Duration (minutes)"
          type="number"
          min={1}
          error={errors.duration_minutes?.message}
          {...register("duration_minutes", { valueAsNumber: true })}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-brand-600" {...register("is_active")} />
        Active (visible to customers and bookable)
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {initial ? "Save changes" : "Create service"}
        </Button>
      </div>
    </form>
  );
}