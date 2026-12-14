import type { FunctionReturnType } from "convex/server";
import type { api } from "../convex/_generated/api";

type Listing = FunctionReturnType<typeof api.listings.mine>[number];

export function OwnerControls({
  published,
  loans,
  onEdit,
  onDelete,
  onReturn,
}: Pick<Listing, "published" | "loans"> & {
  onEdit: () => void;
  onDelete: () => void;
  onReturn: (loan: Listing["loans"][number]) => void;
}) {
  return (
    <>
      {loans.map((loan) => (
        <div key={loan.id} className="loan">
          <p>
            <b>{loan.status}</b> · Starts {loan.startDate} · Due {loan.dueDate}
          </p>
          {(loan.status === "Active" || loan.status === "Overdue") && (
            <button onClick={() => onReturn(loan)}>Mark as returned</button>
          )}
        </div>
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
