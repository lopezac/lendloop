"use client";

import { useAuth } from "@clerk/nextjs";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";

const url = process.env.NEXT_PUBLIC_CONVEX_URL;
if (!url) {
  throw new Error(
    "Run npm run dev:convex first to set NEXT_PUBLIC_CONVEX_URL.",
  );
}
const client = new ConvexReactClient(url);

export function ConvexClientProvider({
  children,
  withClerk,
}: {
  children: ReactNode;
  withClerk: boolean;
}) {
  return withClerk ? (
    <ConvexProviderWithClerk client={client} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  ) : (
    <ConvexProvider client={client}>{children}</ConvexProvider>
  );
}
