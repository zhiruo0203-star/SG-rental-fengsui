"use client";

import { DECISION_STATUSES, type Status } from "@/lib/types";

export function StatusToggle({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (status: Status) => void;
  disabled?: boolean;
}) {
  return (
    <div className="status-toggle" role="group" aria-label="看房决定">
      {DECISION_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          className={`status-toggle-btn ${status === "满意" ? "good" : status === "淘汰" ? "out" : "wait"} ${value === status ? "on" : ""}`}
          disabled={disabled}
          onClick={() => {
            if (value !== status) onChange(status);
          }}
        >
          {status}
        </button>
      ))}
    </div>
  );
}
