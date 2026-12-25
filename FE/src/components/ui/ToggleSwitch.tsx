"use client";

import { useCallback } from "react";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  checkedColor?: string;
  uncheckedColor?: string;
  className?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  checkedColor = "bg-[#6D28D9] border-[#6D28D9]",
  uncheckedColor = "bg-[#E2E8F0] border-[#78859A]",
  className,
}: ToggleSwitchProps) {
  const handleClick = useCallback(() => {
    if (!disabled) onChange(!checked);
  }, [onChange, checked, disabled]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      onClick={handleClick}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${checked ? checkedColor : uncheckedColor} ${className ?? ""}`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
          checked ? "translate-x-5.5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}
