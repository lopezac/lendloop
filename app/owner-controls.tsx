import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";

type Listing = FunctionReturnType<typeof api.listings.mine>[number];

export function OwnerControls({
  published,
  loans,
  onEdit,
  onDelete,
}: Pick<Listing, "published" | "loans"> & {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      {loans.map(({ status, startDate, dueDate }, index) => (
        <p key={index}>
          <b>{status}</b> · Starts {startDate} · Due {dueDate}
        </p>
      ))}
      {!published ? (
        <strong>Removed</strong>
      ) : (
        <>
          {loans.length > 0 && (
            <p>All loans must be returned before deletion.</p>
          )}
          <div className="actions">
            <button onClick={onEdit}>Edit</button>
            <button
              className="danger"
              disabled={loans.length > 0}
              onClick={onDelete}
            >
              Delete
            </button>
          </div>
        </>
      )}
    </>
  );
}
