import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { ActionDialog, useAction } from "./action-dialog";

export function RequestDialog({
  tool,
  close,
  sent,
}: {
  tool: { id: Id<"listings">; name: string; available: boolean };
  close: () => void;
  sent: () => void;
}) {
  const submit = useMutation(api.requests.submit);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  return (
    <ActionDialog
      title={`Request ${tool.name}`}
      confirm="Send request"
      disabled={
        !startDate || !endDate || startDate < today || endDate < startDate
      }
      close={close}
      submit={async () => {
        await submit({ listingId: tool.id, startDate, endDate });
        sent();
      }}
    >
      {!tool.available && (
        <p>This tool is out today. You can request future dates.</p>
      )}
      <p>
        Both dates count. For one day, choose the same date twice. All dates use
        UTC.
      </p>
      <label>
        Start date
        <input
          type="date"
          required
          min={today}
          value={startDate}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        End date
        <input
          type="date"
          required
          min={startDate || today}
          value={endDate}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
      {endDate && endDate < startDate && (
        <p role="status">Choose an end date on or after the start date.</p>
      )}
    </ActionDialog>
  );
}

const decisions = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
};

export function Requests({ incoming }: { incoming: boolean }) {
  const received = useQuery(api.requests.incoming, incoming ? {} : "skip");
  const submitted = useQuery(api.requests.mine, incoming ? "skip" : {});
  const requests = incoming ? received : submitted;
  if (!requests) return <p role="status">Loading requests…</p>;
  if (!requests.length)
    return (
      <p role="status">
        {incoming
          ? "No incoming requests yet."
          : "You haven’t requested any tools yet."}
      </p>
    );
  return (
    <ul aria-labelledby="catalog-title">
      {requests.map((request) => (
        <li key={request.id}>
          <h3>{request.name}</h3>
          <strong className={request.status}>
            {decisions[request.status]}
          </strong>
          <div>
            {"borrower" in request && <p>Requested by {request.borrower}</p>}
            <p>
              {request.startDate}
              {request.startDate !== request.endDate && ` – ${request.endDate}`}
            </p>
          </div>
          {"loan" in request && request.loan && (
            <p>
              <b>{request.loan.status}</b> · Due {request.loan.dueDate}
            </p>
          )}
          {"borrower" in request && request.status === "pending" && (
            <DecisionControls id={request.id} />
          )}
        </li>
      ))}
    </ul>
  );
}

function DecisionControls({ id }: { id: Id<"borrowRequests"> }) {
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const { busy, run, error } = useAction();
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          className="primary"
          disabled={busy}
          onClick={() => run(() => approve({ id }))}
        >
          Approve
        </button>
        <button disabled={busy} onClick={() => run(() => decline({ id }))}>
          Decline
        </button>
      </div>
    </>
  );
}
