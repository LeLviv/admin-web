"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/theme-provider";

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const emptySubscribe = () => () => {};

export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`inline-flex items-center rounded-md border border-border bg-bg p-0.5 ${
        compact ? "" : "w-full"
      }`}
    >
      {THEME_OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = mounted && theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${option.label} theme`}
            title={`${option.label} theme`}
            onClick={() => setTheme(option.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
              compact ? "" : "flex-1"
            } ${
              active
                ? "bg-surface text-text shadow-xs"
                : "text-text-muted hover:text-text"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {compact ? null : <span>{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
