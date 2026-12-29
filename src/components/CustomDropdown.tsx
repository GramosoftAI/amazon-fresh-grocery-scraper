import { useEffect, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  title: string;
  subtitle?: string;
  flag?: string;
  badge?: string;
  mono?: boolean;
}

interface CustomDropdownProps {
  id: string;
  labelId: string;
  value: string;
  options: DropdownOption[];
  onChange: (nextValue: string) => void;
  disabled?: boolean;
}

export default function CustomDropdown({
  id,
  labelId,
  value,
  options,
  onChange,
  disabled = false,
}: CustomDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`dropdown${open ? " open" : ""}`}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        className="dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-value`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span id={`${id}-value`} className="dropdown-value">
          {selected.flag && <span className="opt-flag">{selected.flag}</span>}
          <span className={selected.mono ? "mono" : undefined}>{selected.title}</span>
          {selected.badge && <span className="code-tag">{selected.badge}</span>}
        </span>
        <svg
          className="chevron"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && !disabled && (
        <div className="dropdown-menu" role="listbox" aria-labelledby={labelId}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`dropdown-option${isSelected ? " selected" : ""}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <div className="opt-main">
                  {opt.flag && <span className="opt-flag">{opt.flag}</span>}
                  <div>
                    <span className={`opt-title${opt.mono ? " mono" : ""}`}>{opt.title}</span>
                    {opt.subtitle && <span className="opt-sub">{opt.subtitle}</span>}
                  </div>
                </div>
                {isSelected && <span className="opt-check">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
