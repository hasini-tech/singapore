"use client";

import React from "react";

type Pill = { id: string; label: string };

type Props = {
  pills: Pill[];
  activeId: string;
  onChange: (id: string) => void;
};

export default function PillTabs({ pills, activeId, onChange }: Props) {
  return (
    <div
      style={{
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
        marginTop: "8px",
      }}
    >
      {pills.map((pill) => {
        const active = pill.id === activeId;
        return (
          <button
            key={pill.id}
            onClick={() => onChange(pill.id)}
            style={{
              padding: "9px 12px",
              borderRadius: "999px",
              border: active ? "2px solid var(--primary-color)" : "1px solid var(--border-color)",
              background: active ? "var(--primary-soft)" : "var(--surface-color)",
              fontWeight: 700,
              color: "var(--text-primary)",
              boxShadow: "var(--events-shadow-panel)",
              cursor: "pointer",
              transition: "all 120ms ease",
              fontSize: "0.92rem",
            }}
          >
            {pill.label}
          </button>
        );
      })}
    </div>
  );
}
