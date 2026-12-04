"use client";

import { LoaderCircle, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

const STARTERS = [
  "Recap what I've read",
  "Who is [character]?",
  "Remind me where I left off",
];

export function AskArchivePanel({
  storyId,
  storyTitle,
  isAuthor,
}: {
  storyId: string;
  storyTitle: string;
  isAuthor: boolean;
}) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = question.trim();
    if (pending || value.length < 2) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setPending(true);
    setError("");
    setAnswer("");
    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId, question: value }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : response.status === 429
            ? "You've reached today's Archive limit. Please try again tomorrow."
            : "The Archive could not answer right now.";
        setError(message);
        return;
      }
      if (!response.body) {
        setError("The Archive returned an empty response.");
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        setAnswer((current) => current + decoder.decode(chunk, { stream: true }));
      }
      const finalText = decoder.decode();
      if (finalText) setAnswer((current) => current + finalText);
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setError(requestError instanceof Error ? requestError.message : "The Archive connection was interrupted.");
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="text-sm leading-6 text-[var(--text-soft)]">
          {isAuthor
            ? "As the author, you can ask across your story. Readers get answers only from chapters they have read."
            : "Answers use only chapters you have read. The Archive never reveals what comes next."}
        </p>
        <p className="mt-2 text-xs text-[var(--text-muted)]">{storyTitle}</p>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Starter questions">
        {STARTERS.map((starter) => (
          <button
            key={starter}
            type="button"
            disabled={pending}
            onClick={() => setQuestion(starter)}
            className="min-h-10 rounded-full border border-white/15 bg-white/5 px-3 text-xs text-[var(--text-soft)] transition hover:bg-white/10 disabled:opacity-50"
          >
            {starter}
          </button>
        ))}
      </div>

      <form onSubmit={ask} className="space-y-3">
        <label htmlFor="archive-question" className="block text-xs font-medium text-[var(--text-muted)]">
          What would you like to know?
        </label>
        <textarea
          id="archive-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Ask about a character, place, or moment..."
          className="min-h-24 w-full resize-y rounded-2xl border border-white/15 bg-black/20 p-3 text-sm leading-6 text-white placeholder:text-white/45 focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
        />
        <button
          type="submit"
          disabled={pending || question.trim().length < 2}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 text-sm font-semibold shadow-[var(--glow-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {pending ? "Listening..." : "Ask the Archive"}
          {!pending && <Send size={14} aria-hidden="true" />}
        </button>
      </form>

      {pending && !answer && (
        <p className="text-sm text-[var(--text-muted)]" role="status">The Archive is gathering chapters you have read...</p>
      )}
      {error && <p className="rounded-xl border border-red-200/20 bg-red-300/10 p-3 text-sm text-red-50" role="alert">{error}</p>}
      {answer && (
        <section className="rounded-2xl border border-[var(--gold)]/25 bg-[rgba(255,217,138,.07)] p-4" aria-label="Archive answer">
          <p className="mb-2 text-xs font-medium uppercase tracking-[.15em] text-[var(--gold)]">From the Archive</p>
          <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--text-soft)]" aria-live="polite">{answer}</p>
          {pending && <span className="sr-only" role="status">Answer streaming</span>}
        </section>
      )}
    </div>
  );
}
