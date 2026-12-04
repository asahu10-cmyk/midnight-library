"use client";

import { useState } from "react";
import Link from "next/link";

type Consent = "accepted" | "declined";

export function CookieConsentControls({ initialConsent }: { initialConsent: Consent | null }) {
  const [consent, setConsent] = useState(initialConsent);

  function choose(value: Consent) {
    document.cookie = `ml-cookie-consent=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setConsent(value);
    window.dispatchEvent(new CustomEvent("midnight:cookie-consent", {
      detail: { analytics: value === "accepted" },
    }));
  }

  if (consent) return null;
  return (
    <aside className="glass-solid relative z-50 mx-4 mt-4 rounded-[24px] p-4 shadow-2xl sm:mx-auto sm:flex sm:max-w-3xl sm:items-center sm:justify-between sm:gap-6 sm:p-5" aria-label="Cookie preferences">
      <div>
        <h2 className="font-[family-name:var(--font-playfair)] text-lg font-semibold">A note on cookies</h2>
        <p className="mt-1 max-w-xl text-xs leading-5 text-[var(--text-muted)]">We use a necessary preference cookie to remember this choice. Optional analytics are not currently loaded; they will require your consent before activation.</p>
        <Link href="/legal/privacy" className="mt-1 inline-flex min-h-9 items-center text-xs text-[var(--text-soft)] underline underline-offset-4">Privacy details</Link>
      </div>
      <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
        <button type="button" onClick={() => choose("declined")} className="min-h-11 rounded-full border border-white/20 px-4 text-xs hover:bg-white/10">Decline optional</button>
        <button type="button" onClick={() => choose("accepted")} className="min-h-11 rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-4 text-xs font-semibold shadow-[var(--glow-primary)]">Accept optional</button>
      </div>
    </aside>
  );
}
