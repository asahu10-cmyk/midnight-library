"use client";

import { useState, useTransition } from "react";
import { BookOpen, Check, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/glass/primitives";
import { learnStoryStyleAction, saveStoryMemoryAction } from "@/lib/actions/muse";
import { acceptMuseConsent, useMuseConsent } from "@/lib/ai/client-consent";

type Props = {
  storyId: string;
  authorNotes: string;
  worldNotes: string;
  characters: unknown;
  styleProfile: unknown;
};

function pretty(value: unknown) {
  return JSON.stringify(value ?? {}, null, 2);
}

function characterLines(value: unknown) {
  if (!Array.isArray(value)) return "";
  return value.map((entry) => {
    if (typeof entry === "string") return entry;
    if (!entry || typeof entry !== "object") return "";
    const item = entry as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name : "";
    const notes = typeof item.notes === "string" ? item.notes : "";
    return notes ? `${name} — ${notes}` : name;
  }).filter(Boolean).join("\n");
}

export function VoiceMemoryPanel(props: Props) {
  const [authorNotes, setAuthorNotes] = useState(props.authorNotes);
  const [worldNotes, setWorldNotes] = useState(props.worldNotes);
  const [charactersText, setCharactersText] = useState(characterLines(props.characters));
  const [styleProfileText, setStyleProfileText] = useState(pretty(props.styleProfile));
  const [feedback, setFeedback] = useState("");
  const [pending, startTransition] = useTransition();
  const consented = useMuseConsent();
  const [showConsent, setShowConsent] = useState(false);

  function save() {
    setFeedback("");
    startTransition(async () => {
      const result = await saveStoryMemoryAction({
        storyId: props.storyId,
        authorNotes,
        worldNotes,
        charactersText,
        styleProfileText,
      });
      setFeedback(result.error ?? result.success ?? "Saved.");
    });
  }

  function learnStyle() {
    if (!consented) {
      setShowConsent(true);
      return;
    }
    setFeedback("");
    startTransition(async () => {
      const result = await learnStoryStyleAction(props.storyId);
      if (result.error) {
        setFeedback(result.error);
        return;
      }
      if (result.profile) {
        setStyleProfileText(pretty(result.profile));
        setFeedback("Your voice profile is ready. Review it and save any edits.");
      }
    });
  }

  return (
    <details className="mt-8 group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="grid size-10 place-items-center rounded-xl bg-violet-300/10 text-violet-200"><BookOpen size={18} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Voice &amp; memory</span>
          <span className="mt-0.5 block text-xs text-[var(--text-muted)]">Private notes that help Muse stay consistent</span>
        </span>
        <span className="text-sm text-[var(--text-muted)] group-open:rotate-180" aria-hidden="true">⌄</span>
      </summary>
      <GlassCard className="mt-3 space-y-5 p-4 sm:p-6">
        <p className="text-sm leading-6 text-[var(--text-soft)]">These notes are private to your studio. Muse uses them only when you choose to include story memory.</p>
        {showConsent && <div className="rounded-2xl border border-violet-200/15 bg-violet-200/[0.04] p-4">
          <h3 className="font-[family-name:var(--font-playfair)] text-lg font-semibold">Before learning your style</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">Your eligible, non-AI-assisted chapter text will be sent to Anthropic’s commercial API to analyze writing traits. Its commercial terms state customer content is not used to train models by default. Review the generated profile before using it.</p>
          <nav className="mt-3 flex flex-wrap gap-4 text-sm text-violet-200 underline underline-offset-4">
            <a href="/legal/terms" target="_blank" rel="noreferrer">Terms</a><a href="/legal/privacy" target="_blank" rel="noreferrer">Privacy</a><a href="/legal/content-policy" target="_blank" rel="noreferrer">Content Policy</a><a href="https://www.anthropic.com/legal/commercial-terms" target="_blank" rel="noreferrer">Anthropic terms</a>
          </nav>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => { acceptMuseConsent(); setShowConsent(false); }} className="min-h-10 rounded-full bg-violet-200/15 px-4 text-sm text-violet-100">I understand, continue</button>
            <button type="button" onClick={() => setShowConsent(false)} className="min-h-10 rounded-full border border-white/15 px-4 text-sm">Not now</button>
          </div>
        </div>}
        <label className="block text-sm font-medium">Author notes
          <textarea value={authorNotes} onChange={(event) => setAuthorNotes(event.target.value)} maxLength={5000} rows={3} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 text-sm" placeholder="Themes, continuity rules, or reminders for yourself…" />
        </label>
        <label className="block text-sm font-medium">World notes
          <textarea value={worldNotes} onChange={(event) => setWorldNotes(event.target.value)} maxLength={5000} rows={4} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 text-sm" placeholder="Setting details, history, rules, and unresolved mysteries…" />
        </label>
        <label className="block text-sm font-medium">Characters <span className="font-normal text-[var(--text-muted)]">(one per line; optional details after —)</span>
          <textarea value={charactersText} onChange={(event) => setCharactersText(event.target.value)} maxLength={5000} rows={4} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 text-sm" placeholder={"Mara — cartographer, distrusts the tide\nIvo — keeper of the lantern"} />
        </label>
        <label className="block text-sm font-medium">Learned style profile <span className="font-normal text-[var(--text-muted)]">(editable JSON)</span>
          <textarea value={styleProfileText} onChange={(event) => setStyleProfileText(event.target.value)} maxLength={5000} rows={8} spellCheck={false} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 font-mono text-xs" />
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={learnStyle} disabled={pending} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/20 px-4 text-sm hover:bg-white/10 disabled:opacity-50"><Sparkles size={16} /> Learn my style</button>
          <button type="button" onClick={save} disabled={pending} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 text-sm font-semibold disabled:opacity-50"><Check size={16} /> {pending ? "Saving…" : "Save voice & memory"}</button>
        </div>
        {feedback && <p className="text-sm text-[var(--text-soft)]" role="status">{feedback}</p>}
      </GlassCard>
    </details>
  );
}
