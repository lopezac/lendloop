import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

// Convex throws when an auth config reads a missing environment variable.
let issuer: string | undefined;
try {
  issuer = env.CLERK_JWT_ISSUER_DOMAIN;
} catch {
  // Guest-only development has no trusted issuer.
}

export default {
  providers: issuer ? [{ domain: issuer, applicationID: "convex" }] : [],
} satisfies AuthConfig;
