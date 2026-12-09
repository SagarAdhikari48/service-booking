"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/context/AuthContext";
import { homeFor } from "@/lib/api";

/** Only allow internal paths like "/bookings" – never   "https://..." */
function safeNextPath(): string | null {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

/**
 * For login/register pages: as soon as a user is logged in (already, or just now),
 * send them to ?next=... or to their role's home page.
 */
export function useGuestOnly() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace(safeNextPath() ?? homeFor(user.role));
  }, [loading, user, router]);

  return { user, loading };
}