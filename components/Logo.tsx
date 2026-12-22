export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="8" fill="#1b1f2e" />
      <path d="M7 16 16 8l9 8v9H7z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="23.5" cy="8.5" r="3.2" fill="#f97316" />
      <path d="M13 25v-5h6v5" fill="#f97316" />
    </svg>
  );
}
