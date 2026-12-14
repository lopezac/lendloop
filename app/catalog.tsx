"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { MemberCatalog } from "./member-catalog";
import { api } from "@/convex/_generated/api";
import { ToolIcon } from "./tool-icon";

export function Catalog() {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
    <SessionCatalog />
  ) : (
    <GuestCatalog />
  );
}

function SessionCatalog() {
  const { isAuthenticated } = useConvexAuth();
  return isAuthenticated ? <MemberCatalog /> : <GuestCatalog />;
}

function GuestCatalog() {
  const tools = useQuery(api.catalog.availableToday);

  return (
    <section className="catalog">
      <h2 id="catalog-title">Available today</h2>
      {!tools ? (
        <p role="status">Loading tools…</p>
      ) : tools.length === 0 ? (
        <p role="status">No tools are available today. Check back soon.</p>
      ) : (
        <ul aria-labelledby="catalog-title">
          {tools.map(({ name, category }, index) => (
            <li key={index}>
              <ToolIcon name={name} category={category} />
              <div>
                <h3>{name}</h3>
                <p>{category}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
