export const fields = [
  { key: "name", label: "Tool name", limit: 100 },
  { key: "category", label: "Category", limit: 60 },
  { key: "condition", label: "Condition", limit: 60 },
  { key: "description", label: "Description", limit: 500 },
] as const;

export type Details = Record<(typeof fields)[number]["key"], string>;

export function validationError(details: Details) {
  for (const { key, label, limit } of fields) {
    if (!details[key].trim()) return label + " is required.";
    if (details[key].length > limit) return label + " is too long.";
  }
}
