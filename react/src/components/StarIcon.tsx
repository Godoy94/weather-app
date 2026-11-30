export function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-[var(--accent)]" aria-hidden="true">
      <path
        d="M12 3.4 14.7 9l6.1.6-4.6 4 1.4 6-5.6-3.3L6.4 19.6 7.8 13.6 3.2 9.6 9.3 9z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
