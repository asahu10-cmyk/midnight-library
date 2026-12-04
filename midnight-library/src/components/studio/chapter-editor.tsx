"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { ArrowLeft, Bold, Check, Clock3, Eye, Heading2, Heading3, Italic, List, ListOrdered, Minus, Quote, Redo2, Save, Sparkles, Underline, Undo2, X } from "lucide-react";
import Link from "next/link";
import { GlassCard, GlassInput } from "@/components/glass/primitives";
import { saveChapterAction } from "@/lib/actions/studio";
import { MusePanel, type MuseSelection } from "@/components/studio/muse-panel";
import { proseToTiptap } from "@/lib/ai/output";

type ChapterData = {
  id: string;
  story_id: string;
  title: string;
  content: unknown;
  content_html: string;
  author_note: string | null;
  status: "draft" | "scheduled" | "published";
  scheduled_for: string | null;
  updated_at: string;
  number: number;
  word_count: number;
  ai_assisted: boolean;
};

type DraftCopy = {
  title: string;
  note: string;
  content: unknown;
  aiAssisted?: boolean;
  changedAt: number;
};

export function ChapterEditor({
  story,
  chapter,
  aiEnabled,
}: {
  story: { id: string; title: string; slug: string; is_published: boolean };
  chapter: ChapterData;
  aiEnabled: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(chapter.title);
  const [authorNote, setAuthorNote] = useState(chapter.author_note ?? "");
  const [wordCount, setWordCount] = useState(chapter.word_count);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(chapter.updated_at);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  const [scheduleValue, setScheduleValue] = useState("");
  const [recovered, setRecovered] = useState(false);
  const [online, setOnline] = useState(true);
  const [aiAssisted, setAiAssisted] = useState(chapter.ai_assisted);
  const [museSelection, setMuseSelection] = useState<MuseSelection | null>(null);
  const editVersion = useRef(0);
  const saveRef = useRef<(intent: "autosave" | "draft" | "publish" | "schedule") => Promise<boolean>>(async () => false);
  const draftKey = `midnight-library:chapter:${chapter.id}`;
  const persistLocal = useCallback((draft: Omit<DraftCopy, "changedAt">) => {
    try { localStorage.setItem(draftKey, JSON.stringify({ ...draft, changedAt: currentTime() })); } catch { /* Storage may be disabled or full. */ }
  }, [draftKey]);

  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      link: { openOnClick: false, protocols: ["http", "https"] },
      codeBlock: false,
    }),
    Placeholder.configure({ placeholder: "Begin with a sentence…" }),
  ], []);
  const editor = useEditor({
    extensions,
    content: chapter.content as never,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "chapter-prose min-h-[45vh] outline-none",
        "aria-label": "Chapter text editor",
      },
      handleDOMEvents: {
        blur: () => {
          window.setTimeout(() => { void saveRef.current("autosave"); }, 0);
          return false;
        },
      },
    },
    onUpdate: useCallback(({ editor: current }: { editor: Editor }) => {
      editVersion.current++;
      setDirty(true);
      setWordCount(countWords(current.getText()));
      persistLocal({ title, note: authorNote, content: current.getJSON(), aiAssisted });
    }, [aiAssisted, authorNote, persistLocal, title]),
  });

  useEffect(() => {
    if (!editor) return;
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(draftKey);
        if (!saved) return;
        const local = JSON.parse(saved) as DraftCopy;
        if (local.changedAt > new Date(chapter.updated_at).getTime() && window.confirm("A newer local draft was found. Recover it?")) {
          editor.commands.setContent(local.content as never, { emitUpdate: false });
          setTitle(local.title);
          setAuthorNote(local.note);
          if (typeof local.aiAssisted === "boolean") setAiAssisted(local.aiAssisted);
          setWordCount(countWords(editor.getText()));
          setDirty(true);
          setRecovered(true);
        }
      } catch { /* Ignore damaged local recovery data. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [editor, draftKey, chapter.updated_at]);

  const save = useCallback(async (intent: "autosave" | "draft" | "publish" | "schedule") => {
    if (!editor) return false;
    if (saving) return false;
    if (intent === "autosave" && !dirty) return true;
    const version = editVersion.current;
    setSaving(true);
    setMessage("");
    const scheduledFor = intent === "schedule" && scheduleValue
      ? new Date(scheduleValue).toISOString()
      : undefined;
    let result: Awaited<ReturnType<typeof saveChapterAction>>;
    try {
      result = await saveChapterAction({
        storyId: story.id,
        chapterId: chapter.id,
        title,
        authorNote,
        content: editor.getJSON(),
        html: editor.getHTML(),
        intent,
        aiAssisted,
        ...(scheduledFor ? { scheduledFor } : {}),
      });
    } catch {
      setSaving(false);
      setDirty(true);
      setMessage("The network interrupted this save. Your work remains on this device and will sync when you reconnect.");
      persistLocal({ title, note: authorNote, content: editor.getJSON(), aiAssisted });
      return false;
    }
    setSaving(false);
    if (result.error) {
      setDirty(true);
      setMessage(`${result.error} Your work remains saved on this device.`);
      persistLocal({ title, note: authorNote, content: editor.getJSON(), aiAssisted });
      return false;
    }
    setSavedAt(new Date().toISOString());
    if (version === editVersion.current) {
      setDirty(false);
      try { localStorage.removeItem(draftKey); } catch { /* Local recovery is optional. */ }
    }
    setMessage(result.success ?? "Saved.");
    router.refresh();
    return true;
  }, [aiAssisted, authorNote, chapter.id, dirty, draftKey, editor, persistLocal, router, saving, scheduleValue, story.id, title]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(() => {
    const timer = window.setInterval(() => { void saveRef.current("autosave"); }, 5000);
    const onOnline = () => { if (dirty) void saveRef.current("autosave"); };
    const updateOnline = () => setOnline(navigator.onLine);
    updateOnline();
    window.addEventListener("online", onOnline);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, [dirty]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    const guard = (event: MouseEvent) => {
      if (!dirty || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank") return;
      if (!window.confirm("You have unsaved changes. Leave this chapter?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [dirty]);

  function changedTitle(value: string) {
    editVersion.current++;
    setTitle(value);
    setDirty(true);
    persistLocal({ title: value, note: authorNote, content: editor?.getJSON() ?? chapter.content, aiAssisted });
  }
  function changedNote(value: string) {
    editVersion.current++;
    setAuthorNote(value);
    setDirty(true);
    persistLocal({ title, note: value, content: editor?.getJSON() ?? chapter.content, aiAssisted });
  }
  function changedAiAssisted(value: boolean) {
    editVersion.current++;
    setAiAssisted(value);
    setDirty(true);
    persistLocal({ title, note: authorNote, content: editor?.getJSON() ?? chapter.content, aiAssisted: value });
  }
  const closeMuse = useCallback(() => setMuseSelection(null), []);
  function openMuse() {
    if (!editor || !aiEnabled) return;
    const { from, to } = editor.state.selection;
    setMuseSelection({
      from,
      to,
      selectedText: editor.state.doc.textBetween(from, to, "\n"),
      previousText: editor.state.doc.textBetween(0, from, "\n").slice(-24000),
    });
  }
  function insertMuseContent(content: ReturnType<typeof proseToTiptap>, replace: boolean) {
    if (!editor || !museSelection) return;
    const range = replace
      ? { from: museSelection.from, to: museSelection.to }
      : { from: museSelection.from, to: museSelection.from };
    editor.chain().focus().insertContentAt(range, content.content).run();
    setAiAssisted(true);
    setDirty(true);
    persistLocal({ title, note: authorNote, content: editor.getJSON(), aiAssisted: true });
    setMuseSelection(null);
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[rgba(17,9,42,.94)] px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Link href={`/studio/story/${story.id}`} className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 hover:bg-white/10" aria-label="Back to chapter list"><ArrowLeft size={18} /></Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-[var(--text-muted)]">{story.title} · Chapter {chapter.number}</p>
            <p className="flex items-center gap-1 text-xs text-[var(--text-soft)]" aria-live="polite">
              {saving ? <><Clock3 size={12} /> Saving…</> : dirty ? "Unsaved changes" : <><Check size={12} /> Saved {new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</>}
              {!online && <span className="ml-1 text-[var(--gold)]">· Offline</span>}
            </p>
          </div>
          <button type="button" onClick={() => setPreview(!preview)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-3 text-sm hover:bg-white/10" aria-label={preview ? "Edit chapter" : "Preview chapter"} aria-pressed={preview}>
            {preview ? <X size={16} /> : <Eye size={16} />}<span className="hidden sm:inline">{preview ? "Edit" : "Preview"}</span>
          </button>
          <button type="button" onClick={() => void save("autosave")} disabled={saving} className="grid size-11 place-items-center rounded-full border border-white/20 hover:bg-white/10 disabled:opacity-50" aria-label="Save chapter"><Save size={17} /></button>
        </div>
      </header>
      <section className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
        {recovered && <p className="mb-4 rounded-2xl border border-violet-300/30 bg-violet-300/10 p-3 text-sm" role="status">Recovered your latest local draft. It will sync when your connection is available.</p>}
        <label htmlFor="chapter-title" className="mb-2 block text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">Chapter title</label>
        <GlassInput id="chapter-title" value={title} onChange={(event) => changedTitle(event.target.value)} maxLength={150} className="mb-5 h-14 rounded-2xl font-[family-name:var(--font-playfair)] text-xl" />
        <GlassCard className="overflow-visible p-3 sm:p-5">
          {!preview && <div className="studio-toolbar sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 mb-4 flex gap-1 overflow-x-auto rounded-2xl border border-white/15 p-1.5 shadow-xl" role="toolbar" aria-label="Text formatting">
            <ToolButton label="Bold" active={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={17} /></ToolButton>
            <ToolButton label="Italic" active={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={17} /></ToolButton>
            <ToolButton label="Underline" active={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()}><Underline size={17} /></ToolButton>
            <ToolButton label="Heading 2" active={editor?.isActive("heading", { level: 2 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={17} /></ToolButton>
            <ToolButton label="Heading 3" active={editor?.isActive("heading", { level: 3 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={17} /></ToolButton>
            <ToolButton label="Block quote" active={editor?.isActive("blockquote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()}><Quote size={17} /></ToolButton>
            <ToolButton label="Bullet list" active={editor?.isActive("bulletList")} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={17} /></ToolButton>
            <ToolButton label="Numbered list" active={editor?.isActive("orderedList")} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={17} /></ToolButton>
            <ToolButton label="Scene break" onClick={() => editor?.chain().focus().setHorizontalRule().run()}><Minus size={17} /></ToolButton>
            <span className="mx-1 my-2 w-px shrink-0 bg-white/15" aria-hidden="true" />
            <ToolButton label="Undo" onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={17} /></ToolButton>
            <ToolButton label="Redo" onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={17} /></ToolButton>
            {aiEnabled && <ToolButton label="Open Muse" onClick={openMuse}><Sparkles size={17} /></ToolButton>}
          </div>}
          {preview ? (
            <ReaderPreview content={editor?.getJSON()} />
          ) : (
            <EditorContent editor={editor} />
          )}
          <div className="mt-5 flex justify-end border-t border-white/10 pt-3 text-xs text-[var(--text-muted)]" aria-live="polite">
            {wordCount.toLocaleString()} words
          </div>
        </GlassCard>
        <div className="mt-5">
          <label htmlFor="author-note" className="mb-2 block text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">Author note <span className="normal-case tracking-normal">(optional)</span></label>
          <textarea id="author-note" value={authorNote} onChange={(event) => changedNote(event.target.value)} maxLength={5000} rows={3} placeholder="A brief note for readers…" className="glass-input w-full resize-y rounded-2xl p-4 text-sm" />
          <p className="mt-1 text-right text-xs text-[var(--text-muted)]">{authorNote.length}/5000</p>
        </div>
        {aiEnabled && <label className="mt-4 flex min-h-11 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-[var(--text-soft)]">
          <input type="checkbox" checked={aiAssisted} onChange={(event) => changedAiAssisted(event.target.checked)} className="accent-violet-300" />
          <span>This chapter includes AI-assisted writing <span className="text-xs text-[var(--text-muted)]">(disclosed to readers)</span></span>
        </label>}
        <div className="mt-6 flex flex-col gap-3 rounded-[24px] border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" onClick={() => void save("draft")} disabled={saving} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/20 px-5 text-sm font-medium hover:bg-white/10 disabled:opacity-50">Save draft</button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="schedule-time">Schedule publish date and time</label>
            <input id="schedule-time" type="datetime-local" value={scheduleValue} onChange={(event) => setScheduleValue(event.target.value)} className="glass-input min-h-11 min-w-0 rounded-full px-3 text-sm" />
            <button type="button" onClick={() => void save("schedule")} disabled={saving || !scheduleValue} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/20 px-4 text-sm hover:bg-white/10 disabled:opacity-50"><Clock3 size={16} /> Schedule</button>
            <button type="button" onClick={() => void save("publish")} disabled={saving || wordCount < 1} className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 text-sm font-semibold shadow-[var(--glow-primary)] disabled:opacity-50">Publish</button>
          </div>
        </div>
        {message && <p className="mt-3 text-sm text-[var(--text-soft)]" role="status">{message}</p>}
      </section>
      {museSelection && <MusePanel
        storyId={story.id}
        selection={museSelection}
        onClose={closeMuse}
        onInsert={insertMuseContent}
      />}
    </main>
  );
}

function ToolButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" title={label} aria-label={label} aria-pressed={active} onClick={onClick} className={`grid size-10 shrink-0 place-items-center rounded-xl hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--gold)] ${active ? "bg-violet-300/20 text-white" : "text-[var(--text-soft)]"}`}>{children}</button>;
}

function ReaderPreview({ content }: { content: unknown }) {
  return <article className="reader-preview chapter-prose min-h-[40vh]">{renderNodes((content as Record<string, unknown> | undefined)?.content)}</article>;
}

function renderNodes(value: unknown): React.ReactNode {
  if (!Array.isArray(value)) return null;
  return value.map((node, index) => {
    if (!node || typeof node !== "object") return null;
    const item = node as Record<string, unknown>;
    const key = `${String(item.type)}-${index}`;
    if (item.type === "text") {
      const text = String(item.text ?? "");
      const marks = Array.isArray(item.marks) ? item.marks as Record<string, unknown>[] : [];
      let output: React.ReactNode = text;
      for (const mark of marks) {
        if (mark.type === "bold") output = <strong key={key}>{output}</strong>;
        if (mark.type === "italic") output = <em key={key}>{output}</em>;
        if (mark.type === "underline") output = <u key={key}>{output}</u>;
        if (mark.type === "strike") output = <s key={key}>{output}</s>;
        if (mark.type === "code") output = <code key={key}>{output}</code>;
        if (mark.type === "link") {
          const href = (mark.attrs as Record<string, unknown> | undefined)?.href;
          if (typeof href === "string" && /^https?:\/\//i.test(href)) output = <a key={key} href={href} target="_blank" rel="noopener noreferrer">{output}</a>;
        }
      }
      return <span key={key}>{output}</span>;
    }
    if (item.type === "horizontalRule") return <hr key={key} />;
    if (item.type === "hardBreak") return <br key={key} />;
    const children = renderNodes(item.content);
    if (item.type === "heading") {
      return item.attrs && (item.attrs as Record<string, unknown>).level === 3 ? <h3 key={key}>{children}</h3> : <h2 key={key}>{children}</h2>;
    }
    if (item.type === "blockquote") return <blockquote key={key}>{children}</blockquote>;
    if (item.type === "bulletList") return <ul key={key}>{children}</ul>;
    if (item.type === "orderedList") return <ol key={key}>{children}</ol>;
    if (item.type === "listItem") return <li key={key}>{children}</li>;
    return <p key={key}>{children}</p>;
  });
}

function countWords(value: string) {
  return value.trim().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

function currentTime() {
  return Date.now();
}
