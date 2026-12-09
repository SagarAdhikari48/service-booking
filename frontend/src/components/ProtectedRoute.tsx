"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { homeFor } from "@/lib/api";
import type { UserRole } from "@/lib/types";

interface Props {
  roles?: UserRole[]; // omit = any logged-in user
  children: ReactNode;
}

/** Renders children only for logged-in users with an allowed role; redirects everyone else. */
export function ProtectedRoute({ roles, children }: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const allowed = !!user && (!roles || roles.includes(user.role));

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (!allowed) {
      router.replace(homeFor(user.role)); // logged in, wrong role -> their own home
    }
  }, [loading, user, allowed, pathname, router]);

  if (loading || !allowed) return <PageSpinner />;
  return <>{children}</>;
}