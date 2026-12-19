// Small line icons for the Saved screen's card headings. Decorative: the heading text says what they mean.

function LineIcon({ path, className }: { path: string; className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={path} />
    </svg>
  );
}

export function CarIcon({ className }: { className?: string }) {
  return <LineIcon className={className} path="M5 17h14M6 17v2M18 17v2M4 13l2-6h12l2 6v4H4zM7.5 14h.01M16.5 14h.01" />;
}

export function LockerIcon({ className }: { className?: string }) {
  return <LineIcon className={className} path="M6 3h12v18H6zM15 11v2" />;
}

export function PinIcon({ className }: { className?: string }) {
  return <LineIcon className={className} path="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 100 5 2.5 2.5 0 000-5z" />;
}
