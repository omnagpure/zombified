"use client";
// Reading comfort: text size, story font, background effects.
// Each choice is saved straight away in a cookie (no Save button needed)
// and applied to the page at once, so you can see the difference.
import { useState } from "react";
import StoryBody from "@/components/StoryBody";
import {
  DEFAULT_PREFS,
  PREF_COOKIES,
  prefsToDataAttributes,
  type ReadingPrefs,
} from "@/lib/reading-prefs";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Saves the settings in cookies and updates <html>'s data attributes.
function applyPrefs(prefs: ReadingPrefs) {
  for (const key of Object.keys(PREF_COOKIES) as (keyof ReadingPrefs)[]) {
    document.cookie = `${PREF_COOKIES[key]}=${prefs[key]}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  }
  const html = document.documentElement;
  html.removeAttribute("data-text");
  html.removeAttribute("data-font");
  html.removeAttribute("data-fx");
  for (const [name, value] of Object.entries(prefsToDataAttributes(prefs))) {
    html.setAttribute(name, value);
  }
}

const SAMPLE =
  "The radio crackled once, then went quiet. Somewhere below the window, something dragged its feet across the broken glass.";

export default function ReadingSettings({ initial }: { initial: ReadingPrefs }) {
  const [prefs, setPrefs] = useState(initial);

  function update(change: Partial<ReadingPrefs>) {
    const next = { ...prefs, ...change };
    setPrefs(next);
    applyPrefs(next);
  }

  return (
    <div className="space-y-7">
      <Choice
        legend="Story text size"
        name="text"
        value={prefs.text}
        onChange={(v) => update({ text: v })}
        options={[
          { value: "sm", label: "Small" },
          { value: "md", label: "Normal" },
          { value: "lg", label: "Large" },
          { value: "xl", label: "Extra large" },
        ]}
      />

      <Choice
        legend="Story font"
        name="font"
        value={prefs.font}
        onChange={(v) => update({ font: v })}
        options={[
          { value: "serif", label: "Book (serif)" },
          { value: "sans", label: "Clean (sans-serif)" },
        ]}
      />

      <Choice
        legend="Fog, grain and flicker"
        name="fx"
        value={prefs.fx}
        onChange={(v) => update({ fx: v })}
        options={[
          { value: "on", label: "On" },
          { value: "off", label: "Off (calmer, lighter on old phones)" },
        ]}
        hint="If your device is set to “reduce motion”, movement is already turned down for you."
      />

      {/* Live preview, using the real story styles */}
      <div className="rounded-sm border border-edge bg-surface px-5 py-4">
        <p className="mb-2 font-type text-[0.7rem] uppercase tracking-[0.25em] text-muted">Preview</p>
        <StoryBody markdown={SAMPLE} />
      </div>

      <button
        type="button"
        onClick={() => update(DEFAULT_PREFS)}
        className="font-type text-xs uppercase tracking-[0.2em] text-muted underline-offset-4 hover:text-foreground hover:underline"
      >
        Reset to defaults
      </button>
    </div>
  );
}

// A row of pill-shaped radio buttons.
function Choice<T extends string>({
  legend,
  name,
  value,
  onChange,
  options,
  hint,
}: {
  legend: string;
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  hint?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-type text-xs uppercase tracking-[0.25em] text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={`cursor-pointer rounded-full border px-4 py-1.5 font-type text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-toxic ${
                checked
                  ? "border-blood bg-blood/20 text-foreground"
                  : "border-edge text-muted hover:border-muted hover:text-foreground"
              }`}
            >
              {/* The real radio button is hidden; the label is what you see. */}
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
      {hint && <p className="mt-2 font-hand text-lg text-muted">{hint}</p>}
    </fieldset>
  );
}
