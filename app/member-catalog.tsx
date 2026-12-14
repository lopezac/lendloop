import { OwnerControls } from "./owner-controls";
import { useQuery, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ActionDialog } from "./action-dialog";
import { RequestDialog, Requests } from "./requests";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { fields, validationError, type Details } from "@/listing-fields";
import { ToolIcon } from "./tool-icon";

type Owned = FunctionReturnType<typeof api.listings.mine>[number];
type Published = FunctionReturnType<typeof api.catalog.all>["tools"][number];
type ListingAction =
  { kind: "create" } | { kind: "edit" | "delete"; tool: Owned };
type Action =
  | ListingAction
  | { kind: "request"; tool: Published }
  | { kind: "return"; tool: Owned; loan: Owned["loans"][number] };
const views = [
  "Catalog",
  "My listings",
  "My requests",
  "Incoming requests",
] as const;

export function MemberCatalog() {
  const [view, setView] = useState<(typeof views)[number]>("Catalog");
  const mine = view === "My listings";
  const [category, setCategory] = useState("");
  const [action, setAction] = useState<Action | null>(null);
  const catalog = useQuery(
    api.catalog.all,
    view === "Catalog" ? { category } : "skip",
  );
  const owned = useQuery(api.listings.mine, mine ? {} : "skip");
  const tools = mine ? owned : catalog?.tools;
  const markReturned = useMutation(api.loans.markReturned);
  const close = () => setAction(null);
  return (
    <section className="catalog member">
      <nav aria-label="Tools">
        {views.map((title) => (
          <button
            key={title}
            aria-pressed={view === title}
            onClick={() => {
              setView(title);
              if (title === "Catalog") setCategory("");
            }}
          >
            {title}
          </button>
        ))}
        <button
          className="primary"
          onClick={() => setAction({ kind: "create" })}
        >
          List a tool
        </button>
      </nav>
      <div className="toolbar">
        <h2 id="catalog-title">{view}</h2>
        {view === "Catalog" && (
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
      {view === "My requests" || view === "Incoming requests" ? (
        <Requests incoming={view === "Incoming requests"} />
      ) : !tools ? (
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
                {tool.available ? "Available" : "Unavailable"}
              </strong>
              <div>
                <p>Condition · {tool.condition}</p>
                <p>{tool.description}</p>
              </div>
              {"canRequest" in tool && tool.canRequest && (
                <div className="actions">
                  <button onClick={() => setAction({ kind: "request", tool })}>
                    Request
                  </button>
                </div>
              )}
              {"loans" in tool && (
                <OwnerControls
                  published={tool.published}
                  loans={tool.loans}
                  onReturn={(loan) => setAction({ kind: "return", tool, loan })}
                  onEdit={() => setAction({ kind: "edit", tool })}
                  onDelete={() => setAction({ kind: "delete", tool })}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {action?.kind === "request" ? (
        <RequestDialog
          tool={action.tool}
          close={close}
          sent={() => {
            setView("My requests");
            close();
          }}
        />
      ) : action?.kind === "return" ? (
        <ActionDialog
          title="Record return?"
          close={close}
          confirm="Confirm return"
          submit={async () => {
            await markReturned({ id: action.loan.id });
            close();
          }}
        >
          <p>
            Confirm that you received {action.tool.name} back for the loan due{" "}
            {action.loan.dueDate}. This ends your access to the loan.
          </p>
        </ActionDialog>
      ) : (
        action && (
          <ListingDialog
            action={action}
            close={close}
            saved={() => {
              setView("My listings");
              close();
            }}
          />
        )
      )}
    </section>
  );
}

function ListingDialog({
  action,
  close,
  saved,
}: {
  action: ListingAction;
  close: () => void;
  saved: () => void;
}) {
  const [details, setDetails] = useState<Details>(() => {
    if (action.kind === "create")
      return { name: "", category: "", condition: "", description: "" };
    const { name, category, condition, description } = action.tool;
    return { name, category, condition, description };
  });
  const create = useMutation(api.listings.create);
  const edit = useMutation(api.listings.edit);
  const remove = useMutation(api.listings.remove);
  const deleting = action.kind === "delete";
  const invalid = !deleting && validationError(details);
  return (
    <ActionDialog
      title={
        deleting
          ? "Delete listing?"
          : action.kind === "create"
            ? "List a tool"
            : "Edit listing"
      }
      confirm={
        deleting
          ? "Confirm deletion"
          : action.kind === "create"
            ? "Publish"
            : "Save changes"
      }
      danger={deleting}
      disabled={!!invalid}
      close={close}
      submit={async () => {
        if (action.kind === "create") await create(details);
        else if (action.kind === "edit")
          await edit({ ...details, id: action.tool.id });
        else await remove({ id: action.tool.id });
        saved();
      }}
    >
      {deleting ? (
        <p>
          Remove {action.tool.name} from both catalogs and My listings? All
          pending requests will be declined.
        </p>
      ) : (
        fields.map(({ key, label, limit }) => {
          const props = {
            required: true,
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
    </ActionDialog>
  );
}
