"use client";

import React from "react";

type Tab = {
  id: string;
  label: string;
};

type Props = {
  tabs: Tab[];
  activeId: string;
  onChange: (id: string) => void;
};

const SectionTabs: React.FC<Props> = ({ tabs, activeId, onChange }) => {
  return (
    <div
      style={{
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
        padding: "6px 0",
      }}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            style={{
              padding: "9px 12px",
              borderRadius: "999px",
              border: active ? "2px solid var(--primary-color)" : "1px solid var(--border-color)",
              background: active ? "var(--primary-soft)" : "var(--surface-color)",
              fontWeight: 700,
              color: active ? "var(--primary-color)" : "var(--text-primary)",
              boxShadow: "var(--events-shadow-panel)",
              cursor: "pointer",
              transition: "all 120ms ease",
              fontSize: "0.92rem",
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default SectionTabs;
