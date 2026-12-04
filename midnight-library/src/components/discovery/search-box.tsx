"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

const RECENT_SEARCH_KEY = "midnight-library:recent-searches";

function readRecentSearches() {
  try {
    const stored = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) ?? "[]");
    return Array.isArray(stored)
      ? stored.filter((item): item is string => typeof item === "string").slice(0, 5)
      : [];
  } catch {
    return [] as string[];
  }
}

function storeRecentSearch(query: string) {
  try {
    const updated = [query, ...readRecentSearches().filter((item) => item !== query)].slice(0, 5);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(updated));
  } catch {
    // Search remains usable when browser storage is unavailable.
  }
}

export function SearchBox({
  initialValue = "",
  smart,
  className = "",
}: {
  initialValue?: string;
  smart?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initialValue);
  const [recent, setRecent] = useState<string[]>([]);
  const [showRecent, setShowRecent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function navigate(query: string, replace = false) {
    const cleaned = query.trim().slice(0, 100);
    if (!cleaned) return;
    storeRecentSearch(cleaned);
    setRecent(readRecentSearches());
    setShowRecent(false);
    const destination = `/search?q=${encodeURIComponent(cleaned)}${smart === false ? "&smart=0" : ""}`;
    if (replace || pathname === "/search") router.replace(destination);
    else router.push(destination);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timer.current) clearTimeout(timer.current);
    navigate(value);
  }

  function change(next: string) {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    if (next.trim().length >= 2) {
      timer.current = setTimeout(() => navigate(next, pathname === "/search"), 450);
    }
  }

  return (
    <div className={`relative ${className}`}>
      <form
        action="/search"
        method="get"
        onSubmit={submit}
        role="search"
        className="glass flex min-h-14 items-center gap-3 rounded-full px-4"
      >
        <Search aria-hidden="true" size={19} className="shrink-0 text-[var(--text-muted)]" />
        <input
          type="search"
          name="q"
          value={value}
          onChange={(event) => change(event.target.value)}
          onFocus={() => {
            setRecent(readRecentSearches());
            setShowRecent(true);
          }}
          onBlur={() => setTimeout(() => setShowRecent(false), 120)}
          placeholder="Search stories, authors, or tags"
          aria-label="Search stories, authors, or tags"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <button
          type="submit"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[rgba(164,123,255,.2)] text-[var(--text)] transition hover:bg-[rgba(164,123,255,.35)]"
          aria-label="Search"
        >
          <Search size={16} aria-hidden="true" />
        </button>
      </form>
      {showRecent && !value && recent.length > 0 && (
        <div className="glass-solid absolute inset-x-0 top-[calc(100%+8px)] z-30 rounded-2xl p-3">
          <p className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[.18em] text-[var(--text-muted)]">
            Recent searches
          </p>
          {recent.map((item) => (
            <button
              key={item}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setValue(item);
                navigate(item);
              }}
              className="block min-h-11 w-full rounded-xl px-3 text-left text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
