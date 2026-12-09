"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export default function Home() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    fetch(API_URL.replace(/\/api\/v1$/, "") + "/health")
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("unreachable"));
  }, []);

  return (
    <main className="mx-auto max-w-xl p-10">
      <h1 className="text-3xl font-bold text-brand-600">ServiceBook</h1>
      <p className="mt-4">
        Backend status: <strong>{status}</strong>
      </p>
    </main>
  );
}