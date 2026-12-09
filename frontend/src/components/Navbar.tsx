"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { homeFor } from "@/lib/api";

const PUBLIC_LINKS = [{ href: "/services", label: "Services" }];
const CUSTOMER_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/services", label: "Services" },
  { href: "/bookings", label: "My bookings" },
];
const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/bookings", label: "Bookings" },
];

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = !user ? PUBLIC_LINKS : user.role === "ADMIN" ? ADMIN_LINKS : CUSTOMER_LINKS;

  // "/admin" must not stay highlighted on "/admin/services"
  const isActive = (href: string) =>
    href === "/admin" || href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    router.push("/login");
  }

  const linkClass = (href: string) =>
    `rounded-md px-3 py-2 text-sm font-medium ${
      isActive(href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:text-slate-900"
    }`;

  return (
    <header className="relative border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href={user ? homeFor(user.role) : "/"} className="text-lg font-bold text-brand-600">
          ServiceBook
        </Link>

        {/* Hamburger button: mobile only */}
        <button
          className="rounded-md px-2 py-1 text-2xl text-slate-600 sm:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          ☰
        </button>

        {/* Mobile: dropdown panel when open. Desktop (sm+): always a row. */}
        <div
          className={`${menuOpen ? "flex" : "hidden"} absolute inset-x-0 top-full z-40 flex-col gap-1 border-b
            border-slate-200 bg-white p-4 sm:static sm:flex sm:flex-row sm:items-center sm:gap-2 sm:border-0 sm:p-0`}
        >
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass(link.href)} onClick={() => setMenuOpen(false)}>
              {link.label}
            </Link>
          ))}

          {!loading &&
            (user ? (
              <div className="flex items-center gap-3 pt-2 sm:pl-4 sm:pt-0">
                <span className="text-sm text-slate-500">{user.full_name}</span>
                <Button size="sm" variant="secondary" onClick={handleLogout}>
                  Log out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pt-2 sm:pl-4 sm:pt-0">
                <Link href="/login" className={linkClass("/login")} onClick={() => setMenuOpen(false)}>
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign up
                </Link>
              </div>
            ))}
        </div>
      </nav>
    </header>
  );
}