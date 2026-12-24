/** A slice of toast wearing a day dot. */
export function MarkIcon({ size = 30 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M8 3h16a6 6 0 0 1 3 11.200V26a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V14.200A6 6 0 0 1 8 3z" fill="currentColor" />
    <circle cx="16" cy="17.500" r="6" fill="#f0761a" />
  </svg>;
}

export function Mark() {
  return <span className="logo"><MarkIcon />Rusk</span>;
}
