import type { ReactNode } from "react";

import { ProtectedRoute } from "@/components/ProtectedRoute";

// Every page under /admin is for admins only.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ProtectedRoute roles={["ADMIN"]}>{children}</ProtectedRoute>;
}