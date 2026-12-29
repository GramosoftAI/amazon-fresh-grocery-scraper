import type { GroceryIconType } from "../types/fresh";

export default function GroceryIcon({ type }: { type: GroceryIconType }) {
  const bg =
    type === "produce"
      ? "#dcfce7"
      : type === "berry"
        ? "#ffe4e6"
        : type === "bread"
          ? "#fef3c7"
          : "#dbeafe";

  return (
    <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill={bg} />

      {type === "milk" && (
        <>
          <path d="M22 22h20l-2 29a2 2 0 0 1-2 1.8H26a2 2 0 0 1-2-1.8L22 22Z" fill="#ffffff" stroke="#064a91" strokeWidth="2.4" />
          <path d="M22 22l5-8h10l5 8" fill="#bfdbfe" stroke="#064a91" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="25" y="31" width="14" height="10" rx="2" fill="#10b981" opacity="0.85" />
        </>
      )}

      {type === "eggs" && (
        <>
          <ellipse cx="24" cy="36" rx="9" ry="12" fill="#fed7aa" stroke="#b45309" strokeWidth="2.2" />
          <ellipse cx="39" cy="32" rx="9" ry="12" fill="#ffedd5" stroke="#b45309" strokeWidth="2.2" />
          <ellipse cx="32" cy="40" rx="8.5" ry="11" fill="#ffffff" stroke="#d97706" strokeWidth="2.2" />
        </>
      )}

      {type === "produce" && (
        <>
          <path d="M32 48c12 0 18-10 16-24-14-2-24 4-24 16 0 5 3 8 8 8Z" fill="#10b981" stroke="#047857" strokeWidth="2.2" />
          <path d="M21 43c6-6 12-12 22-17" fill="none" stroke="#dcfce7" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="22" cy="25" r="6" fill="#34d399" stroke="#047857" strokeWidth="2" />
        </>
      )}

      {type === "berry" && (
        <>
          <path d="M32 50c-10-4-16-14-14-22 2-6 8-8 14-6 6-2 12 0 14 6 2 8-4 18-14 22Z" fill="#f43f5e" stroke="#be123c" strokeWidth="2.2" />
          <path d="M24 22c3-4 6-5 8-6 2 1 5 2 8 6-4 0-6 1-8 3-2-2-4-3-8-3Z" fill="#10b981" stroke="#047857" strokeWidth="1.8" />
          <circle cx="27" cy="33" r="1.5" fill="#ffe4e6" />
          <circle cx="36" cy="34" r="1.5" fill="#ffe4e6" />
          <circle cx="32" cy="40" r="1.5" fill="#ffe4e6" />
        </>
      )}

      {type === "bread" && (
        <>
          <path d="M17 31a10 10 0 0 1 10-10h10a10 10 0 0 1 10 10v3a4 4 0 0 1-2 3.5V46a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3v-8.5a4 4 0 0 1-2-3.5v-3Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2.2" />
          <path d="M24 29c3-3 6-3 8 0M34 29c3-3 5-3 7 0" fill="none" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {type === "pantry" && (
        <>
          <rect x="20" y="18" width="24" height="32" rx="4" fill="#ffffff" stroke="#064a91" strokeWidth="2.2" />
          <rect x="24" y="27" width="16" height="12" rx="2" fill="#93c5fd" />
          <rect x="26" y="13" width="12" height="5" rx="2" fill="#064a91" />
        </>
      )}
    </svg>
  );
}
