"use client";

import { useEffect, useRef, useState } from "react";
import { Clipboard, LoaderCircle, Sparkles, WandSparkles, X } from "lucide-react";
import { proseToTiptap } from "@/lib/ai/output";
import { acceptMuseConsent, useMuseConsent } from "@/lib/ai/client-consent";

export type MuseMode = "draft" | "continue" | "rewrite" | "brainstorm";
export type MuseSelection = {
  from: number;
  to: number;
  selectedText: string;
  previousText: string;
};

const MODES: { id: MuseMode; label: string }[] = [
  { id: "draft", label: "Draft chapter" },
  { id: "continue", label: "Continue" },
  { id: "rewrite", label: "Rewrite" },
  { id: "brainstorm", label: "Brainstorm" },
];
const TONES = ["My voice", "Lyrical", "Tense", "Warm", "Wry", "Dreamlike"];

type Props = {
  storyId: string;
  selection: MuseSelection;
  onClose: () => void;
  onInsert: (content: ReturnType<typeof proseToTiptap>, replace: boolean) => void;
};

export function MusePanel({ storyId, selection, onClose, onInsert }: Props) {
  const consented = useMuseConsent();
  const [mode, setMode] = useState<MuseMode>("draft");
  const [brief, setBrief] = useState("");
  const [beatsText, setBeatsText] = useState("");
  const [length, setLength] = useState<"short" | "standard" | "long">("standard");
  const [tone, setTone] = useState("My voice");
  const [matchStyle, setMatchStyle] = useState(true);
  const [useMemory, setUseMemory] = useState(true);
  const [styleSample, setStyleSample] = useState("");
  const [rewritePreset, setRewritePreset] = useState("tighten");
  const [instruction, setInstruction] = useState("");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [streaming, setStreaming] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      controllerRef.current?.abort();
    };
  }, [onClose]);

  function acceptConsent() {
    acceptMuseConsent();
  }

  async function generate(adjustment?: "retry" | "shorter" | "longer" | "refine") {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStreaming(true);
    setError("");
    setNotice("");
    setPreview("");
    const beats = beatsText.split("\n").map((beat) => beat.trim()).filter(Boolean).slice(0, 8);
    const finish = () => {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setStreaming(false);
      }
    };
    let response: Response;
    try {
      response = await fetch("/api/ai/write", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/plain" },
        signal: controller.signal,
        body: JSON.stringify({
          storyId,
          mode,
          brief,
          beats,
          length,
          tone,
          matchStyle,
          useStoryMemory: useMemory,
          styleSample,
          previousText: selection.previousText,
          selection: selection.selectedText,
          rewritePreset,
          instruction: adjustment === "shorter"
            ? "Make the previous output about 25% shorter without losing its key beats."
            : adjustment === "longer"
              ? "Expand the previous output by about 25% with meaningful detail, not filler."
              : instruction,
          priorOutput: adjustment ? preview : undefined,
          adjustment,
        }),
      });
    } catch (fetchError) {
      if (!controller.signal.aborted) {
        setError(fetchError instanceof Error ? fetchError.message : "The request could not reach Muse.");
      }
      finish();
      return;
    }
    if (!response.ok) {
      let message = "Muse could not generate a preview.";
      try {
        const body = await response.json() as { error?: unknown };
        if (typeof body.error === "string") message = body.error;
      } catch {
        // Keep the readable status message when the server did not return JSON.
      }
      setError(message);
      finish();
      return;
    }
    if (!response.body) {
      setError("Muse returned no response stream.");
      finish();
      return;
    }
    try {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let output = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        output += decoder.decode(value, { stream: true });
        setPreview(output);
      }
      output += decoder.decode();
      setPreview(output);
      if (!output.trim()) setError("Muse returned an empty preview. Try again with a little more detail.");
    } catch (streamError) {
      if (!controller.signal.aborted) {
        setError(streamError instanceof Error ? streamError.message : "The Muse stream was interrupted.");
      }
    } finally {
      finish();
    }
  }

  async function copyPreview() {
    try {
      await navigator.clipboard.writeText(preview);
      setNotice("Preview copied.");
    } catch {
      setError("Clipboard access was unavailable. Select and copy the preview text instead.");
    }
  }

  const canGenerate = mode === "draft" || mode === "brainstorm"
    ? brief.trim().length >= 2
    : mode === "continue"
      ? Boolean(selection.previousText.trim())
      : Boolean(selection.selectedText.trim());

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-sm md:items-stretch md:justify-end" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="muse-title" className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[rgba(21,13,44,.98)] shadow-2xl md:h-full md:max-h-none md:w-[min(100%,520px)] md:rounded-l-[28px] md:rounded-tr-none">
        <header className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
          <span className="grid size-10 place-items-center rounded-2xl border border-violet-200/20 bg-violet-200/[0.08] text-violet-100"><Sparkles size={18} /></span>
          <div className="min-w-0 flex-1">
            <h2 id="muse-title" className="font-[family-name:var(--font-playfair)] text-xl font-semibold">Muse</h2>
            <p className="text-xs text-[var(--text-muted)]">A quiet collaborator. You stay in control.</p>
          </div>
          <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-full text-[var(--text-soft)] hover:bg-white/10" aria-label="Close Muse"><X size={18} /></button>
        </header>

        {!consented ? (
          <div className="overflow-y-auto p-5 sm:p-7">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--gold)]">Before you begin</p>
            <h3 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">Your writing stays yours.</h3>
            <p className="mt-3 text-sm leading-6 text-[var(--text-soft)]">When you ask Muse for help, the details you provide and relevant story context are sent to our AI provider, Anthropic, to generate a response. Midnight Library uses Anthropic’s commercial API, whose terms say customer content is not used to train models by default. AI output can be inaccurate or unsuitable; review it before using it. You decide what to insert, and chapters you mark AI-assisted are disclosed to readers.</p>
            <p className="mt-3 text-sm leading-6 text-[var(--text-soft)]">Your story context is used only for the feature you request. Do not include private information you do not want processed by the service provider.</p>
            <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-violet-200 underline decoration-violet-200/30 underline-offset-4" aria-label="AI use policies">
              <a href="/legal/terms" target="_blank" rel="noreferrer">Terms</a>
              <a href="/legal/privacy" target="_blank" rel="noreferrer">Privacy</a>
              <a href="/legal/content-policy" target="_blank" rel="noreferrer">Content Policy</a>
              <a href="https://www.anthropic.com/legal/commercial-terms" target="_blank" rel="noreferrer">Anthropic terms</a>
            </nav>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={acceptConsent} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 text-sm font-semibold">I understand, continue</button>
              <button type="button" onClick={onClose} className="min-h-11 rounded-full border border-white/20 px-5 text-sm hover:bg-white/10">Not now</button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex gap-1 overflow-x-auto border-b border-white/10 px-3 py-2 sm:px-5" role="tablist" aria-label="Muse mode">
              {MODES.map((item) => <button key={item.id} type="button" role="tab" aria-selected={mode === item.id} onClick={() => { controllerRef.current?.abort(); controllerRef.current = null; setStreaming(false); setMode(item.id); setError(""); setPreview(""); }} className={`min-h-10 shrink-0 rounded-full px-3 text-xs sm:text-sm ${mode === item.id ? "bg-violet-200/15 text-violet-100" : "text-[var(--text-muted)] hover:bg-white/5"}`}>{item.label}</button>)}
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {(mode === "draft" || mode === "brainstorm") && (
                <label className="block text-sm font-medium">{mode === "draft" ? "The seed of your chapter" : "What are you exploring?"}
                  <textarea value={brief} onChange={(event) => setBrief(event.target.value)} maxLength={1200} rows={3} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 text-sm" placeholder="A cartographer discovers an island that appears only on maps drawn by the lost…" />
                </label>
              )}
              {mode === "continue" && <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm leading-6 text-[var(--text-soft)]">{selection.previousText ? "Muse will continue from the text before your editor cursor." : "Place the cursor after some chapter text, then open Muse to continue."}</p>}
              {mode === "rewrite" && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-xs uppercase tracking-wide text-[var(--text-muted)]">Selected passage</p>
                    <p className="mt-2 line-clamp-5 whitespace-pre-wrap text-sm text-[var(--text-soft)]">{selection.selectedText || "Select text in the editor, then open Muse to rewrite it."}</p>
                  </div>
                  <label className="block text-sm font-medium">Rewrite direction
                    <select value={rewritePreset} onChange={(event) => setRewritePreset(event.target.value)} className="glass-input mt-2 min-h-11 w-full rounded-xl px-3 text-sm">
                      <option value="tighten">Tighten</option><option value="expand">Expand with detail</option><option value="show-dont-tell">Show, don’t tell</option><option value="grammar">Grammar and clarity</option><option value="custom">Custom instruction</option>
                    </select>
                  </label>
                  {rewritePreset === "custom" && <label className="block text-sm font-medium">Your instruction
                    <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} maxLength={800} rows={2} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 text-sm" placeholder="Keep the meaning, but make the exchange more hesitant." />
                  </label>}
                </div>
              )}
              {(mode === "draft" || mode === "brainstorm") && <label className="block text-sm font-medium">Story beats <span className="font-normal text-[var(--text-muted)]">(optional; one per line)</span>
                <textarea value={beatsText} onChange={(event) => setBeatsText(event.target.value)} maxLength={2400} rows={3} className="glass-input mt-2 w-full resize-y rounded-2xl p-3 text-sm" placeholder={"She finds a map in a tide pool\nThe map shows tomorrow’s storm"} />
              </label>}
              {mode !== "rewrite" && <div>
                <p className="text-sm font-medium">Length</p>
                <div className="mt-2 flex gap-2" role="group" aria-label="Draft length">
                  {(["short", "standard", "long"] as const).map((item) => <button key={item} type="button" aria-pressed={length === item} onClick={() => setLength(item)} className={`min-h-10 flex-1 rounded-full border px-3 text-xs capitalize ${length === item ? "border-violet-200/40 bg-violet-200/10 text-violet-100" : "border-white/10 text-[var(--text-muted)]"}`}>{item}{item === "short" ? " · 300w" : item === "standard" ? " · 700w" : " · 1200w"}</button>)}
                </div>
              </div>}
              <div>
                <p className="text-sm font-medium">Tone</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TONES.map((item) => <button key={item} type="button" aria-pressed={tone === item} onClick={() => { setTone(item); if (item === "My voice") setMatchStyle(true); }} className={`min-h-9 rounded-full border px-3 text-xs ${tone === item ? "border-[var(--gold)]/40 bg-[var(--gold)]/10 text-[var(--gold)]" : "border-white/10 text-[var(--text-muted)]"}`}>{item}</button>)}
                </div>
              </div>
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.025] p-3">
                <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={matchStyle} onChange={(event) => setMatchStyle(event.target.checked)} className="mt-0.5 accent-violet-300" /><span><span className="block font-medium">Match my style</span><span className="mt-0.5 block text-xs text-[var(--text-muted)]">Uses eligible non-AI chapters and your learned style profile.</span></span></label>
                <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={useMemory} onChange={(event) => setUseMemory(event.target.checked)} className="mt-0.5 accent-violet-300" /><span><span className="block font-medium">Use story memory</span><span className="mt-0.5 block text-xs text-[var(--text-muted)]">Includes continuity notes and relevant story context.</span></span></label>
                {matchStyle && <label className="block text-xs text-[var(--text-muted)]">Paste a style sample <span>(optional, only for this request)</span>
                  <textarea value={styleSample} onChange={(event) => setStyleSample(event.target.value)} maxLength={6000} rows={2} className="glass-input mt-2 w-full resize-y rounded-xl p-3 text-sm text-white" placeholder="Paste a passage in your own voice…" />
                </label>}
              </div>
              {mode === "rewrite" && rewritePreset !== "custom" && <label className="block text-sm font-medium">Additional instruction <span className="font-normal text-[var(--text-muted)]">(optional)</span>
                <input value={instruction} onChange={(event) => setInstruction(event.target.value)} maxLength={800} className="glass-input mt-2 min-h-11 w-full rounded-xl px-3 text-sm" placeholder="Preserve the character’s dry humor…" />
              </label>}
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" disabled={!canGenerate || streaming} onClick={() => void generate()} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 text-sm font-semibold shadow-[var(--glow-primary)] disabled:opacity-45"><WandSparkles size={16} /> Generate preview</button>
                {streaming && <button type="button" onClick={() => controllerRef.current?.abort()} className="min-h-11 rounded-full border border-white/15 px-4 text-sm hover:bg-white/10">Stop</button>}
              </div>
              {!canGenerate && <p className="text-xs text-[var(--text-muted)]">{mode === "draft" || mode === "brainstorm" ? "Add a short brief to continue." : mode === "continue" ? "Place your cursor after existing text to continue." : "Select a passage in the chapter before opening Rewrite."}</p>}
              {streaming && <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]" role="status"><LoaderCircle size={14} className="animate-spin" /> Muse is preparing a preview…</p>}
              {error && <p className="rounded-xl border border-rose-200/15 bg-rose-200/[0.06] p-3 text-sm text-rose-100" role="alert">{error}</p>}
              {preview && <section className="rounded-2xl border border-violet-200/15 bg-violet-200/[0.035] p-4" aria-label="Muse preview">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Preview · not in your chapter</h3>
                  <button type="button" onClick={() => void copyPreview()} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs text-[var(--text-muted)] hover:bg-white/10"><Clipboard size={14} /> Copy</button>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[var(--text-soft)]">{preview}</p>
                {!streaming && <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                  <button type="button" onClick={() => void generate("retry")} className="min-h-9 rounded-full border border-white/15 px-3 text-xs hover:bg-white/10">Retry</button>
                  <button type="button" onClick={() => void generate("shorter")} className="min-h-9 rounded-full border border-white/15 px-3 text-xs hover:bg-white/10">Shorter</button>
                  <button type="button" onClick={() => void generate("longer")} className="min-h-9 rounded-full border border-white/15 px-3 text-xs hover:bg-white/10">Longer</button>
                  <input aria-label="Refine instruction" value={instruction} onChange={(event) => setInstruction(event.target.value)} maxLength={800} className="glass-input min-h-9 min-w-[120px] flex-1 rounded-full px-3 text-xs" placeholder="Refine this preview…" />
                  <button type="button" disabled={!instruction.trim()} onClick={() => void generate("refine")} className="min-h-9 rounded-full border border-violet-200/25 px-3 text-xs text-violet-100 hover:bg-violet-200/10 disabled:opacity-40">Refine</button>
                  {mode !== "brainstorm" && <button type="button" disabled={!preview.trim()} onClick={() => onInsert(proseToTiptap(preview), false)} className="min-h-9 rounded-full bg-violet-200/15 px-4 text-xs font-semibold text-violet-100 hover:bg-violet-200/25 disabled:opacity-40">Insert</button>}
                  {mode === "rewrite" && selection.selectedText && <button type="button" disabled={!preview.trim()} onClick={() => onInsert(proseToTiptap(preview), true)} className="min-h-9 rounded-full bg-[var(--gold)]/15 px-4 text-xs font-semibold text-[var(--gold)] hover:bg-[var(--gold)]/25 disabled:opacity-40">Replace selection</button>}
                </div>}
                {notice && <p className="mt-2 text-xs text-[var(--text-muted)]" role="status">{notice}</p>}
              </section>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
