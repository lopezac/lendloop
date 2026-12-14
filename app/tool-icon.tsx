const icons = [
  {
    pattern: /\bdrill\b/i,
    icon: (
      <>
        <path d="M3 6a2 2 0 0 1 2-2h14v10H5a2 2 0 0 1-2-2ZM19 6h5v6h-5m5-3h6M8 14l-2 9h7l2-9M6 23h8a2 2 0 0 1 2 2v3H4v-3a2 2 0 0 1 2-2Z" />
        <path d="M7 8h4m4 10h2l1-4" />
      </>
    ),
  },
  {
    pattern: /\brake\b/i,
    icon: (
      <g transform="rotate(38 16 16)">
        <path d="M14 16V2a2 2 0 0 1 4 0v14l7 5H7l7-5h4M5 21h22M6 21v6m5-6v6m5-6v6m5-6v6m5-6v6" />
      </g>
    ),
  },
  {
    pattern: /\bstand[ -]mixer\b/i,
    icon: (
      <>
        <path d="M6 11a4 4 0 0 1 0-8h16a6 6 0 0 1 6 6v17H8a3 3 0 0 0-3 3h24M6 11h16v15M11 11v4m-3 2q3-5 6 0" />
        <path d="M3 18h16a8 8 0 0 1-16 0ZM7 7h4" />
      </>
    ),
  },
  {
    pattern: /\btent\b/i,
    icon: <path d="m14 4 14 22H4L18 4M11 26l5-9 5 9M2 26h28" />,
  },
  {
    pattern: /\bcircular[ -]saw\b/i,
    icon: (
      <>
        <path d="M3 20a13 13 0 0 1 26 0M2 20h28M7 20a9 9 0 1 0 18 0M10 8V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" />
        <path d="M9 15a8 8 0 0 1 14 0M13 20a3 3 0 0 0 6 0M9 26l2-2m5 5v-3m7 0-2-2" />
      </>
    ),
  },
  {
    pattern: /\bwatering[ -]can\b/i,
    icon: (
      <>
        <path d="M12 13h15v12a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2ZM15 13V9a5 5 0 0 1 10 0v4m2 2a4 4 0 0 1 0 8" />
        <path d="M12 19 5 12l-3 3 10 10M2 15l4-4M17 17h5" />
      </>
    ),
  },
  {
    pattern: /\bpasta[ -](maker|machine|roller)\b/i,
    icon: (
      <>
        <rect x="3" y="9" width="20" height="11" rx="2" />
        <path d="M8 9V3h10v6M7 14h12M23 13h4v8h3M5 20v6H2m19-6v6h3" />
        <path d="M9 16v13m4-13v11m4-11v13" />
      </>
    ),
  },
  {
    pattern: /\blantern\b/i,
    icon: (
      <>
        <path d="M12 7V6a4 4 0 0 1 8 0v1M6 12l5-5h10l5 5ZM9 12v12m14-12v12M6 29l2-5h16l2 5Z" />
        <path d="M16 15c-1 2-3 3-3 6a3 3 0 0 0 6 0c0-2-1-4-3-6Z" />
      </>
    ),
  },
  {
    pattern: /\bladder\b/i,
    icon: (
      <path
        transform="rotate(20 16 16)"
        d="M9 2v28M23 2v28M9 6h14M9 13h14M9 20h14M9 27h14"
      />
    ),
  },
];

export function ToolIcon({
  name,
  category,
}: {
  name: string;
  category: string;
}) {
  const match = icons.find(({ pattern }) => pattern.test(name));

  return (
    <svg
      className="tool-icon"
      data-category={category}
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {match?.icon ?? (
        <path d="m3 9 13-6 13 6v14l-13 6-13-6Zm0 0 13 6 13-6M16 15v14" />
      )}
    </svg>
  );
}
