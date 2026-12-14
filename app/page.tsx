"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function Home() {
  const health = useQuery(api.health.check);

  return (
    <main>
      <svg
        width="80"
        height="48"
        viewBox="0 0 80 48"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="20" stroke="#078463" strokeWidth="8" />
        <circle cx="56" cy="24" r="20" stroke="currentColor" strokeWidth="8" />
        <path d="M24 4a20 20 0 0 1 20 20" stroke="#078463" strokeWidth="8" />
      </svg>
      <h1>LendLoop</h1>
      <p role="status">
        {health ? (
          <>
            Connected to Convex · {health.authenticated ? "Signed in" : "Guest"}
          </>
        ) : (
          "Connecting to Convex…"
        )}
      </p>
    </main>
  );
}
