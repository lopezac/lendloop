"use client";

import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { useConvexAuth } from "convex/react";

export function Account() {
  const { isLoaded, isSignedIn } = useAuth();
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (!isLoaded) return null;

  if (isSignedIn) {
    return (
      <div className="account">
        <span role="status">
          {isLoading
            ? "Signing in…"
            : isAuthenticated
              ? "Signed in"
              : "Session unavailable"}
        </span>
        <UserButton />
      </div>
    );
  }

  return (
    <SignInButton mode="modal">
      <button className="sign-in" type="button">
        Sign in to lend or borrow
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 12h16m-7-7 7 7-7 7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </SignInButton>
  );
}
