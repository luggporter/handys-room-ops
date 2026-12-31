export function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    rooms: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
      </>
    ),
    tools: (
      <>
        <path d="M14.5 6.3a4 4 0 0 0-5.1 5.1l-5.8 5.8a2.1 2.1 0 0 0 3 3l5.8-5.8a4 4 0 0 0 5.1-5.1l-2.7 2.1-2.2-2.2z" />
      </>
    ),
    reservations: (
      <>
        <rect x="4" y="4" width="16" height="17" rx="2" />
        <path d="M8 2v4M16 2v4M4 9h16M8 13h3M8 17h6" />
      </>
    ),
    pending: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    building: (
      <>
        <path d="M4 21h16M6 21V4h12v17M9 7h2M14 7h2M9 11h2M14 11h2M10 21v-5h4v5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    bed: (
      <>
        <path d="M3 18v-6h18v6M3 15h18M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M12 6v6" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
