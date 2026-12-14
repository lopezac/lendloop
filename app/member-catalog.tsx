import { OwnerControls } from "./owner-controls";
import { useQuery, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import { useState, useRef, useEffect } from "react";
import { api } from "@/convex/_generated/api";
import { fields, validationError, type Details } from "@/listing-fields";
import { ToolIcon } from "./tool-icon";

type Owned = FunctionReturnType<typeof api.listings.mine>[number];
type Published = FunctionReturnType<typeof api.catalog.all>["tools"][number];
type Action = { kind: "create" } | { kind: "edit" | "delete"; tool: Owned };

export function MemberCatalog() {
  const [mine, setMine] = useState(false);
  const [category, setCategory] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const catalog = useQuery(api.catalog.all, mine ? "skip" : { category });
  const owned = useQuery(api.listings.mine, mine ? {} : "skip");
  const tools = mine ? owned : catalog?.tools;
  const title = mine ? "My listings" : "Catalog";
  return (
    <section className="catalog member">
      <nav aria-label="Tools">
        <button
          aria-pressed={!mine}
          onClick={() => {
            setMine(false);
            setCategory("");
          }}
        >
          Catalog
        </button>
        <button aria-pressed={mine} onClick={() => setMine(true)}>
          My listings
        </button>
        <button
          className="primary"
          onClick={() => setAction({ kind: "create" })}
        >
          List a tool
        </button>
      </nav>
      <div className="toolbar">
        <h2 id="catalog-title">{title}</h2>
        {!mine && (
          <label>
            Category{" "}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {category && !catalog?.categories.includes(category) && (
                <option>{category}</option>
              )}
              {catalog?.categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!tools ? (
        <p role="status">Loading tools…</p>
      ) : !tools.length ? (
        <p role="status">
          {mine ? "You have no listings yet." : "No matching tools."}
        </p>
      ) : (
        <ul aria-labelledby="catalog-title">
          {tools.map((tool: Published | Owned) => (
            <li key={tool.id}>
              <div className="tool-heading">
                <ToolIcon {...tool} />
                <div>
                  <h3>{tool.name}</h3>
                  <p>{tool.category}</p>
                </div>
              </div>
              <strong className={tool.available ? "available" : "unavailable"}>
                {tool.available ? "Available today" : "Unavailable today"}
              </strong>
              <div>
                <p>Condition · {tool.condition}</p>
                <p>{tool.description}</p>
              </div>
              {"loans" in tool && (
                <OwnerControls
                  published={tool.published}
                  loans={tool.loans}
                  onEdit={() => setAction({ kind: "edit", tool })}
                  onDelete={() => setAction({ kind: "delete", tool })}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {action && (
        <ListingDialog
          action={action}
          close={() => setAction(null)}
          saved={() => {
            setMine(true);
            setAction(null);
          }}
        />
      )}
    </section>
  );
}

function ListingDialog({
  action,
  close,
  saved,
}: {
  action: Action;
  close: () => void;
  saved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [details, setDetails] = useState<Details>(() => {
    if (action.kind === "create")
      return { name: "", category: "", condition: "", description: "" };
    const { name, category, condition, description } = action.tool;
    return { name, category, condition, description };
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const create = useMutation(api.listings.create);
  const edit = useMutation(api.listings.edit);
  const remove = useMutation(api.listings.remove);
  const deleting = action.kind === "delete";
  const invalid = !deleting && validationError(details);
  async function submit() {
    if (busy || invalid) return;
    setBusy(true);
    try {
      if (action.kind === "create") await create(details);
      else if (action.kind === "edit")
        await edit({ ...details, id: action.tool.id });
      else await remove({ id: action.tool.id });
      saved();
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Could not save changes. Please try again.",
      );
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="listing-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <h2 id="listing-title">
          {deleting
            ? "Delete listing?"
            : action.kind === "create"
              ? "List a tool"
              : "Edit listing"}
        </h2>
        {deleting ? (
          <p>Remove {action.tool.name} from both catalogs and My listings?</p>
        ) : (
          fields.map(({ key, label, limit }) => {
            const props = {
              required: true,
              disabled: busy,
              maxLength: limit,
              value: details[key],
              onChange: (
                e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
              ) => setDetails({ ...details, [key]: e.target.value }),
            };
            return (
              <label key={key}>
                {label}
                {key === "description" ? (
                  <textarea rows={4} {...props} />
                ) : (
                  <input {...props} />
                )}
              </label>
            );
          })
        )}
        {invalid && <p role="status">{invalid}</p>}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            className={deleting ? "danger" : "primary"}
            disabled={busy || !!invalid}
          >
            {deleting
              ? "Confirm deletion"
              : action.kind === "create"
                ? "Publish"
                : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
