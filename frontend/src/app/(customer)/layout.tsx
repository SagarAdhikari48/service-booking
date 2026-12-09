import type { ReactNode } from "react";

import { ProtectedRoute } from "@/components/ProtectedRoute";

// Every page inside the (customer) folder is for logged-in customers only.
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return <ProtectedRoute roles={["CUSTOMER"]}>{children}</ProtectedRoute>;
}