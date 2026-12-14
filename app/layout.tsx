import "@fontsource-variable/dm-sans";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ConvexClientProvider } from "./providers";
import "./globals.css";

export const metadata: Metadata = { title: "LendLoop" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const withClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  const app = (
    <ConvexClientProvider withClerk={withClerk}>
      {children}
    </ConvexClientProvider>
  );

  return (
    <html lang="en">
      <body>{withClerk ? <ClerkProvider>{app}</ClerkProvider> : app}</body>
    </html>
  );
}
