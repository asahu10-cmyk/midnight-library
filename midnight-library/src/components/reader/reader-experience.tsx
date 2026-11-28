"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  List,
  MessageCircle,
  Settings2,
  X,
} from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  readerSettingsSchema,
  type ReaderSettingsInput,
} from "@/lib/validators/reader";

type ReaderActionResult = {
  error?: string;
  success?: string;
  voted?: boolean;
  following?: boolean;
  comment?: { id: string; body: string; created_at: string; username: string };
};

async function postReaderAction(
  action: string,
  input: unknown,
): Promise<ReaderActionResult> {
  const response = await fetch("/api/read/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, input }),
  });
  if (!response.ok) return { error: "This action could not be completed." };
  return response.json();
}

export type ReaderChapter = {
  id: string;
  number: number;
  title: string;
  contentHtml: string;
  wordCount: number;
  authorNote: string | null;
  viewCount: number;
  voteCount: number;
  commentCount: number;
};

type ReaderComment = {
  id: string;
  body: string;
  createdAt: string;
  username: string;
  displayName: string | null;
};

type ReaderNode = ReaderChapter & {
  nextNumber: number | null;
  comments: ReaderComment[];
};

type ChapterLink = { id: string; number: number; title: string };
type BookmarkItem = {
  id: string;
  chapterId: string;
  chapterNumber: number;
  title: string;
  scrollPct: number;
};

type Props = {
  story: {
    id: string;
    authorId: string;
    title: string;
    slug: string;
    status: string;
    author: string;
    chapterCount: number;
  };
  chapter: ReaderChapter;
  nextNumber: number | null;
  chapters: ChapterLink[];
  previous: { number: number; title: string } | null;
  next: { number: number; title: string } | null;
  voted: boolean;
  authorFollowed: boolean;
  isSignedIn: boolean;
  initialProgress: number | null;
  initialComments: ReaderComment[];
  bookmarks: BookmarkItem[];
  initialSettings: Record<string, unknown> | null;
};

const DEFAULT_SETTINGS: ReaderSettingsInput = {
  theme: "dark",
  fontFamily: "literata",
  fontSize: 18,
  lineHeight: 1.75,
  paragraphSpacing: 1.25,
  textWidth: 680,
};
const SETTINGS_KEY = "midnight-library-reader-settings-v1";

function routeFor(slug: string, number: number) {
  return `/read/${encodeURIComponent(slug)}/${number}`;
}

function toNode(data: {
  chapter: {
    id: string;
    number: number;
    title: string;
    content_html: string;
    word_count: number;
    author_note: string | null;
    view_count: number;
    vote_count: number;
    comment_count: number;
  };
  nextNumber: number | null;
  comments?: Array<{
    id: string;
    body: string;
    created_at: string;
    username: string;
    display_name: string | null;
  }>;
}): ReaderNode {
  return {
    id: data.chapter.id,
    number: data.chapter.number,
    title: data.chapter.title,
    contentHtml: data.chapter.content_html,
    wordCount: data.chapter.word_count,
    authorNote: data.chapter.author_note,
    viewCount: data.chapter.view_count,
    voteCount: data.chapter.vote_count,
    commentCount: data.chapter.comment_count,
    nextNumber: data.nextNumber,
    comments: (data.comments ?? []).map((comment) => ({
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      username: comment.username,
      displayName: comment.display_name,
    })),
  };
}

const ReaderArticle = memo(function ReaderArticle({
  chapter,
  story,
  isLast,
  onVote,
  voted,
  onComments,
  followPromptStorageKey,
  isSignedIn,
  authorFollowed,
}: {
  chapter: ReaderNode;
  story: Props["story"];
  isLast: boolean;
  onVote: (id: string) => void;
  voted: boolean;
  onComments: (chapter: ReaderNode) => void;
  followPromptStorageKey: string;
  authorFollowed: boolean;
  isSignedIn: boolean;
}) {
  const [showFollow, setShowFollow] = useState(false);
  const [followMessage, setFollowMessage] = useState("");
  const [following, setFollowing] = useState(authorFollowed);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!isLast || !isSignedIn || authorFollowed) return;
    let active = true;
    try {
      if (!localStorage.getItem(followPromptStorageKey)) {
        localStorage.setItem(followPromptStorageKey, "seen");
        window.setTimeout(() => {
          if (active) setShowFollow(true);
        }, 0);
      }
    } catch {
      return;
    }
    return () => {
      active = false;
    };
  }, [authorFollowed, followPromptStorageKey, isLast, isSignedIn]);

  return (
    <article
      className="reader-chapter"
      data-reader-chapter={chapter.number}
      data-chapter-id={chapter.id}
      aria-label={`Chapter ${chapter.number}: ${chapter.title}`}
    >
      <header className="reader-chapter-heading">
        <p className="reader-kicker">Chapter {chapter.number}</p>
        <h1>{chapter.title}</h1>
      </header>
      <div
        className="reader-rich-text"
        data-reader-text
        dangerouslySetInnerHTML={{
          __html: chapter.contentHtml.replace(
            /<img\b(?![^>]*\bloading=)([^>]*)>/gi,
            '<img loading="lazy" decoding="async"$1>',
          ),
        }}
      />
      {chapter.authorNote && (
        <aside className="reader-author-note">
          <span className="reader-kicker">A note from the author</span>
          <p>{chapter.authorNote}</p>
        </aside>
      )}
      <footer className="reader-chapter-end">
        <div className="reader-end-divider" aria-hidden="true">
          <span>End of chapter</span>
        </div>
        <div className="reader-end-actions">
          <button
            type="button"
            className={`reader-vote-cta${voted ? "is-voted" : ""}`}
            onClick={() => onVote(chapter.id)}
          >
            <Heart size={17} fill={voted ? "currentColor" : "none"} />
            {voted ? "You appreciated this chapter" : "Appreciate this chapter"}
          </button>
          <button
            type="button"
            className="reader-subtle-action"
            onClick={() => onComments(chapter)}
          >
            <MessageCircle size={16} /> Read the whispers
          </button>
        </div>
        {chapter.nextNumber ? (
          <Link
            className="reader-next-card"
            href={routeFor(story.slug, chapter.nextNumber)}
          >
            <span>
              <span className="reader-kicker">Continue the story</span>
              <strong>Chapter {chapter.nextNumber}</strong>
            </span>
            <ChevronRight size={20} />
          </Link>
        ) : (
          <div className="reader-next-card reader-next-card-muted">
            <span>
              <span className="reader-kicker">You are up to date</span>
              <strong>
                {story.status === "completed"
                  ? "The story is complete"
                  : "More chapters are coming"}
              </strong>
            </span>
          </div>
        )}
        {showFollow && (
          <div className="reader-follow-prompt">
            <div>
              <span className="reader-kicker">Stay close to the story</span>
              <p>Follow the author to find their next chapter.</p>
              {followMessage && (
                <span className="reader-feedback">{followMessage}</span>
              )}
            </div>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await postReaderAction("follow", {
                    targetId: story.authorId,
                  });
                  if (result.error) setFollowMessage(result.error);
                  else {
                    setFollowing(Boolean(result.following));
                    setFollowMessage(
                      result.following
                        ? "You are following this author."
                        : "Author unfollowed.",
                    );
                  }
                })
              }
            >
              {following ? "Following" : "Follow author"}
            </button>
          </div>
        )}
      </footer>
    </article>
  );
});

export function ReaderExperience({
  story,
  chapter,
  nextNumber,
  chapters,
  previous,
  next,
  voted,
  authorFollowed,
  isSignedIn,
  initialProgress,
  initialComments,
  bookmarks: initialBookmarks,
  initialSettings,
}: Props) {
  const initialNode = useMemo(
    () => ({
      ...chapter,
      nextNumber,
      comments: initialComments,
    }),
    [chapter, initialComments, nextNumber],
  );
  const [mountedChapters, setMountedChapters] = useState<ReaderNode[]>([
    initialNode,
  ]);
  const [activeNumber, setActiveNumber] = useState(chapter.number);
  const [panel, setPanel] = useState<
    "settings" | "toc" | "comments" | "bookmarks" | "report" | null
  >(null);
  const [barsVisible, setBarsVisible] = useState(true);
  const [topAutoHidden, setTopAutoHidden] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [votedById, setVotedById] = useState<Record<string, boolean>>({
    [chapter.id]: voted,
  });
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [commentText, setCommentText] = useState("");
  const [reportReason, setReportReason] = useState("other");
  const [reportNote, setReportNote] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);
  const scrollFrame = useRef<number | null>(null);
  const savingTimer = useRef<number | null>(null);
  const lastWordsByChapter = useRef(new Map<string, number>());
  const wordsPending = useRef(0);
  const viewedIds = useRef(new Set<string>());
  const fetchedNumbers = useRef(new Set<number>());
  const elapsedSeconds = useRef(0);
  const activeNumberRef = useRef(chapter.number);

  const mountedByNumber = useMemo(
    () => new Map(mountedChapters.map((item) => [item.number, item])),
    [mountedChapters],
  );
  const activeChapter = mountedByNumber.get(activeNumber) ?? initialNode;
  const chapterList = chapters;
  const activeIndex = chapterList.findIndex(
    (item) => item.number === activeNumber,
  );
  const previousChapter = useMemo(
    () =>
      activeIndex > 0
        ? chapterList[activeIndex - 1]
        : activeNumber === chapter.number && previous
          ? { ...previous, id: "" }
          : null,
    [activeIndex, activeNumber, chapter.number, chapterList, previous],
  );
  const nextChapter = useMemo(
    () =>
      activeIndex >= 0
        ? (chapterList[activeIndex + 1] ?? null)
        : activeNumber === chapter.number && next
          ? { ...next, id: "" }
          : null,
    [activeIndex, activeNumber, chapter.number, chapterList, next],
  );

  const showFeedback = useCallback((message: string) => {
    setFeedback(message);
    window.setTimeout(() => setFeedback(""), 3800);
  }, []);

  const restoreActiveAddress = useCallback(() => {
    window.requestAnimationFrame(() => {
      const number = activeNumberRef.current;
      const href = routeFor(story.slug, number);
      if (window.location.pathname !== href) {
        History.prototype.replaceState.call(
          window.history,
          window.history.state,
          "",
          href,
        );
      }
      const title =
        rootRef.current
          ?.querySelector<HTMLElement>(`[data-reader-chapter="${number}"] h1`)
          ?.textContent ?? mountedChapters.find((item) => item.number === number)?.title;
      if (title)
        document.title = `${title} — ${story.title} | Midnight Library`;
    });
  }, [mountedChapters, story.slug, story.title]);

  useEffect(() => {
    let restored = DEFAULT_SETTINGS;
    try {
      const local = localStorage.getItem(SETTINGS_KEY);
      const parsed = readerSettingsSchema.safeParse(
        local ? JSON.parse(local) : initialSettings,
      );
      if (parsed.success) restored = parsed.data;
    } catch {
      const parsed = readerSettingsSchema.safeParse(initialSettings);
      if (parsed.success) restored = parsed.data;
    }
    const timer = window.setTimeout(() => {
      setSettings(restored);
      setSettingsLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialSettings]);

  useEffect(() => {
    if (!settingsLoaded) return;
    const root = rootRef.current;
    if (!root) return;
    root.dataset.readerTheme = settings.theme;
    document.documentElement.dataset.readerTheme = settings.theme;
    root.style.setProperty("--reader-font-size", `${settings.fontSize}px`);
    root.style.setProperty("--reader-line-height", String(settings.lineHeight));
    root.style.setProperty(
      "--reader-paragraph-space",
      `${settings.paragraphSpacing}em`,
    );
    root.style.setProperty("--reader-text-width", `${settings.textWidth}px`);
    root.style.setProperty(
      "--reader-font-family",
      settings.fontFamily === "inter"
        ? "var(--font-inter), sans-serif"
        : settings.fontFamily === "lexend"
          ? "var(--font-lexend), 'Trebuchet MS', sans-serif"
          : "var(--font-literata), Georgia, serif",
    );
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Reader preferences remain usable for the current page if storage is unavailable.
    }
    const timer = window.setTimeout(() => {
      void postReaderAction("settings", settings);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [settings, settingsLoaded]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || initialProgress === null || initialProgress <= 0) return;
    const timer = window.setTimeout(() => {
      const article = root.querySelector<HTMLElement>(
        `[data-reader-chapter="${chapter.number}"]`,
      );
      if (article)
        window.scrollTo({
          top: article.offsetTop + article.offsetHeight * initialProgress,
          behavior: "instant",
        });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [chapter.number, initialProgress]);

  useEffect(() => {
    const root = rootRef.current;
    if (root) restoreActiveAddress();
  }, [activeNumber, restoreActiveAddress]);

  const readWordsPast = useCallback((element: HTMLElement) => {
    const blocks = [
      ...element.querySelectorAll<HTMLElement>("p,blockquote,li,h2,h3,h4"),
    ];
    const boundary = window.innerHeight * 0.28;
    let words = 0;
    for (const block of blocks) {
      const count = (block.innerText.trim().match(/\S+/g) ?? []).length;
      if (!count) continue;
      const rect = block.getBoundingClientRect();
      if (rect.bottom <= boundary) words += count;
      else if (rect.top < boundary && rect.height > 0) {
        words += Math.floor(
          count * Math.max(0, Math.min(1, (boundary - rect.top) / rect.height)),
        );
      }
    }
    return words;
  }, []);

  const fetchNextChapter = useCallback(
    async (number: number) => {
      if (fetchedNumbers.current.has(number) || mountedByNumber.has(number))
        return;
      fetchedNumbers.current.add(number);
      try {
        const response = await fetch(
          `/api/read/${encodeURIComponent(story.slug)}/${number}`,
          {
            headers: { Accept: "application/json" },
          },
        );
        if (!response.ok) return;
        const data = await response.json();
        const node = toNode(data);
        setMountedChapters((current) =>
          current.some((item) => item.number === node.number)
            ? current
            : [...current, node].sort((a, b) => a.number - b.number),
        );
      } catch {
        fetchedNumbers.current.delete(number);
      }
    },
    [mountedByNumber, story.slug],
  );

  const requestedCommentChapters = useRef(new Set<string>());
  useEffect(() => {
    if (panel !== "comments") return;
    const node = mountedByNumber.get(activeNumber);
    if (!node || requestedCommentChapters.current.has(node.id)) return;
    requestedCommentChapters.current.add(node.id);
    void fetch(
      `/api/read/${encodeURIComponent(story.slug)}/${node.number}?comments=full`,
      {
        headers: { Accept: "application/json" },
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("Comments unavailable.");
        const data = await response.json();
        const comments = (data.comments ?? []).map(
          (comment: {
            id: string;
            body: string;
            created_at: string;
            username: string;
            display_name: string | null;
          }) => ({
            id: comment.id,
            body: comment.body,
            createdAt: comment.created_at,
            username: comment.username,
            displayName: comment.display_name,
          }),
        );
        setMountedChapters((items) =>
          items.map((item) =>
            item.id === node.id ? { ...item, comments } : item,
          ),
        );
      })
      .catch(() => {
        requestedCommentChapters.current.delete(node.id);
      });
  }, [activeNumber, mountedByNumber, panel, story.slug]);

  const onScroll = useCallback(() => {
    if (scrollFrame.current !== null) return;
    scrollFrame.current = window.requestAnimationFrame(() => {
      scrollFrame.current = null;
      const root = rootRef.current;
      if (!root) return;
      const now = window.scrollY;
      if (now > lastScrollY.current + 2) setTopAutoHidden(true);
      else if (now < lastScrollY.current - 10) setTopAutoHidden(false);
      lastScrollY.current = now;

      const midpoint = now + window.innerHeight * 0.36;
      const articles = [
        ...root.querySelectorAll<HTMLElement>("[data-reader-chapter]"),
      ];
      const current =
        articles.find((item) => {
          const top = item.offsetTop;
          return midpoint >= top && midpoint < top + item.offsetHeight;
        }) ?? articles.at(-1);
      if (!current) return;
      const currentNumber = Number(current.dataset.readerChapter);
      const currentId = current.dataset.chapterId;
      const pct = Math.max(
        0,
        Math.min(
          1,
          (midpoint - current.offsetTop) / Math.max(current.offsetHeight, 1),
        ),
      );
      if (currentNumber !== activeNumberRef.current) {
        activeNumberRef.current = currentNumber;
        setActiveNumber(currentNumber);
      }
      const stale = mountedChapters.filter(
        (item) => item.number < currentNumber - 1,
      );
      if (stale.length) {
        setMountedChapters((items) =>
          items.filter((item) => item.number >= currentNumber - 1),
        );
      }
      const loaded = mountedChapters.find(
        (item) => item.number === currentNumber,
      );
      if (loaded?.nextNumber && pct >= 0.7)
        void fetchNextChapter(loaded.nextNumber);

      if (currentId) {
        if (!viewedIds.current.has(currentId)) {
          viewedIds.current.add(currentId);
          void postReaderAction("view", { chapterId: currentId });
        }
        const node = mountedChapters.find((item) => item.id === currentId);
        if (node) {
          const words = readWordsPast(current);
          const priorWords = lastWordsByChapter.current.get(currentId) ?? 0;
          if (words > priorWords) wordsPending.current += words - priorWords;
          lastWordsByChapter.current.set(
            currentId,
            Math.max(words, priorWords),
          );
          if (savingTimer.current) window.clearTimeout(savingTimer.current);
          savingTimer.current = window.setTimeout(() => {
            void postReaderAction("progress", {
              storyId: story.id,
              chapterId: currentId,
              scrollPct: pct,
            });
          }, 3000);
        }
      }
    });
  }, [
    fetchNextChapter,
    mountedChapters,
    readWordsPast,
    story.id,
  ]);

  useEffect(() => {
    const root = rootRef.current;
    if (root) {
      const current = root.querySelector<HTMLElement>(
        `[data-reader-chapter="${chapter.number}"]`,
      );
      if (current)
        void postReaderAction("view", {
          chapterId: current.dataset.chapterId ?? "",
        });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (scrollFrame.current !== null) {
        window.cancelAnimationFrame(scrollFrame.current);
        scrollFrame.current = null;
      }
      if (savingTimer.current) window.clearTimeout(savingTimer.current);
    };
  }, [chapter.number, onScroll]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      elapsedSeconds.current += 3;
    }, 3000);
    const flush = window.setInterval(() => {
      const words = Math.min(3000, wordsPending.current);
      const seconds = Math.min(1800, elapsedSeconds.current);
      if (!words && !seconds) return;
      wordsPending.current = 0;
      elapsedSeconds.current = 0;
      void postReaderAction("reading", { words, seconds });
    }, 3000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(flush);
      const words = Math.min(3000, wordsPending.current);
      const seconds = Math.min(1800, elapsedSeconds.current);
      if (words || seconds) void postReaderAction("reading", { words, seconds });
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      if (event.key === "Escape") setPanel(null);
      if (event.key === "ArrowLeft" && previousChapter) {
        event.preventDefault();
        router.push(routeFor(story.slug, previousChapter.number));
      }
      if (event.key === "ArrowRight" && nextChapter) {
        event.preventDefault();
        router.push(routeFor(story.slug, nextChapter.number));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nextChapter, previousChapter, router, story.slug]);

  useEffect(() => {
    if (!panel) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPanel(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  function navigateToChapter(number: number) {
    const target = rootRef.current?.querySelector<HTMLElement>(
      `[data-reader-chapter="${number}"]`,
    );
    if (!target) {
      router.push(routeFor(story.slug, number));
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    setPanel(null);
  }

  const toggleVote = useCallback(
    (chapterId: string) => {
      if (!isSignedIn) {
        showFeedback("Sign in to appreciate this chapter.");
        return;
      }
      const currentVote = votedById[chapterId] ?? false;
      setVotedById((votes) => ({ ...votes, [chapterId]: !currentVote }));
      startTransition(async () => {
        const result = await postReaderAction("vote", { chapterId });
        if (result.error || result.voted === undefined) {
          setVotedById((votes) => ({ ...votes, [chapterId]: currentVote }));
          showFeedback(result.error ?? "Your vote could not be saved.");
        } else {
          setVotedById((votes) => ({ ...votes, [chapterId]: result.voted! }));
        }
      });
    },
    [
      isSignedIn,
      showFeedback,
      startTransition,
      votedById,
    ],
  );

  const openComments = useCallback((item: ReaderNode) => {
    if (item.number !== activeNumberRef.current) {
      activeNumberRef.current = item.number;
      setActiveNumber(item.number);
    }
    setPanel("comments");
  }, []);

  function bookmarkCurrent() {
    if (!isSignedIn) {
      showFeedback("Sign in to save a bookmark.");
      return;
    }
    const article = rootRef.current?.querySelector<HTMLElement>(
      `[data-reader-chapter="${activeNumber}"]`,
    );
    if (!article) return;
    const pct = Math.max(
      0,
      Math.min(
        1,
        (window.scrollY + window.innerHeight * 0.3 - article.offsetTop) /
          Math.max(article.offsetHeight, 1),
      ),
    );
    startTransition(async () => {
      const result = await postReaderAction("bookmark", {
        chapterId: activeChapter.id,
        scrollPct: pct,
      });
      if (result.error) showFeedback(result.error);
      else {
        setBookmarks((items) => [
          {
            id: `local-${Date.now()}`,
            chapterId: activeChapter.id,
            chapterNumber: activeChapter.number,
            title: activeChapter.title,
            scrollPct: pct,
          },
          ...items,
        ]);
        showFeedback(result.success ?? "Bookmark saved.");
      }
    });
  }

  function changeSetting<Key extends keyof ReaderSettingsInput>(
    key: Key,
    value: ReaderSettingsInput[Key],
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  const closePanel = () => setPanel(null);
  const selectedComments = activeChapter.comments;

  return (
    <div className="reader-shell" ref={rootRef}>
      <header
        className={`reader-topbar${barsVisible && !topAutoHidden ? "" : " is-hidden"}`}
      >
        <Link
          className="reader-back-link"
          href={`/story/${story.slug}`}
          aria-label="Back to story"
        >
          <ArrowLeft size={18} />
          <span>Story</span>
        </Link>
        <Link className="reader-story-title" href={`/story/${story.slug}`}>
          {story.title}
        </Link>
        <button
          type="button"
          className="reader-icon-button"
          onClick={bookmarkCurrent}
          aria-label="Save a bookmark"
          title="Save bookmark"
        >
          <Bookmark size={18} />
        </button>
      </header>

      <div className="reader-layout">
        <section
          className="reader-main-column"
          aria-label="Story text"
          onClick={(event) => {
            if (
              (event.target as HTMLElement).closest(
                "a,button,input,textarea,select",
              )
            )
              return;
            if (
              Math.abs(event.clientX - window.innerWidth / 2) <
              window.innerWidth * 0.2
            ) {
              setBarsVisible((visible) => !visible);
            }
          }}
        >
          <div className="reader-story-meta">
            <span>By {story.author}</span>
            <span aria-hidden="true">·</span>
            <span>{story.chapterCount} chapters</span>
          </div>
          <div className="reader-chapters">
            {mountedChapters.map((item) => (
              <ReaderArticle
                key={item.id}
                chapter={item}
                story={story}
                isLast={activeNumber === item.number}
                onVote={toggleVote}
                voted={votedById[item.id] ?? false}
                onComments={openComments}
                followPromptStorageKey={`follow-prompt-${story.authorId}`}
                isSignedIn={isSignedIn}
                authorFollowed={authorFollowed}
              />
            ))}
          </div>
        </section>

        <aside className="reader-side-column" aria-label="Reading tools">
          <section className="reader-side-card">
            <span className="reader-kicker">Almanac</span>
            <h2>{story.title}</h2>
            <p>
              Chapter {activeNumber} of {story.chapterCount || "—"}
            </p>
            <button
              type="button"
              className="reader-side-link"
              onClick={() => setPanel("toc")}
            >
              Open table of contents <ChevronRight size={15} />
            </button>
          </section>
          <section className="reader-side-card">
            <span className="reader-kicker">Bookmark</span>
            <p>Keep a place to return to.</p>
            <button
              type="button"
              className="reader-side-link"
              onClick={() => setPanel("bookmarks")}
            >
              Saved places <ChevronRight size={15} />
            </button>
          </section>
          <section className="reader-side-card">
            <span className="reader-kicker">Whispers</span>
            {selectedComments.slice(0, 2).map((comment) => (
              <p className="reader-side-quote" key={comment.id}>
                {comment.body}
              </p>
            ))}
            {!selectedComments.length && (
              <p>Leave a note for the readers who follow.</p>
            )}
            <button
              type="button"
              className="reader-side-link"
              onClick={() => setPanel("comments")}
            >
              Open whispers <ChevronRight size={15} />
            </button>
          </section>
        </aside>
      </div>

      <nav
        className={`reader-bottom-bar${barsVisible ? "" : " is-dismissed"}`}
        aria-label="Reader controls"
      >
        {previousChapter ? (
          <Link
            className="reader-control-icon"
            href={routeFor(story.slug, previousChapter.number)}
            aria-label="Previous chapter"
          >
            <ChevronLeft size={20} />
          </Link>
        ) : (
          <button
            className="reader-control-icon"
            disabled
            aria-label="No previous chapter"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        <button
          type="button"
          className="reader-control"
          onClick={() => setPanel("toc")}
        >
          <List size={17} />
          <span>Contents</span>
        </button>
        <button
          type="button"
          className={`reader-control${votedById[activeChapter.id] ? "is-voted" : ""}`}
          onClick={() => toggleVote(activeChapter.id)}
        >
          <Heart
            size={17}
            fill={votedById[activeChapter.id] ? "currentColor" : "none"}
          />
          <span>Appreciate</span>
        </button>
        <button
          type="button"
          className="reader-control"
          onClick={() => setPanel("comments")}
        >
          <MessageCircle size={17} />
          <span>Whispers</span>
        </button>
        <button
          type="button"
          className="reader-control"
          onClick={() => setPanel("settings")}
        >
          <Settings2 size={17} />
          <span>Type</span>
        </button>
        {nextChapter ? (
          <Link
            className="reader-control-icon reader-control-next"
            href={routeFor(story.slug, nextChapter.number)}
            aria-label="Next chapter"
          >
            <ChevronRight size={20} />
          </Link>
        ) : (
          <button
            className="reader-control-icon reader-control-next"
            disabled
            aria-label="No next chapter"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </nav>

      {feedback && (
        <div className="reader-toast" role="status">
          {feedback}
        </div>
      )}

      {panel && (
        <div
          className="reader-sheet-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePanel();
          }}
        >
          <section
            className="reader-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reader-sheet-title"
          >
            <header className="reader-sheet-header">
              <div>
                <span className="reader-kicker">Reading room</span>
                <h2 id="reader-sheet-title">
                  {
                    {
                      settings: "Reader settings",
                      toc: "Table of contents",
                      comments: "Whispers",
                      bookmarks: "Saved bookmarks",
                      report: "Report this chapter",
                    }[panel]
                  }
                </h2>
              </div>
              <button
                type="button"
                className="reader-icon-button"
                onClick={closePanel}
                aria-label="Close sheet"
              >
                <X size={19} />
              </button>
            </header>
            <div className="reader-sheet-content">
              {panel === "settings" && (
                <div className="reader-settings-form">
                  <fieldset>
                    <legend>Reading theme</legend>
                    <div className="reader-choice-row">
                      {(["light", "dark", "sepia", "black"] as const).map(
                        (theme) => (
                          <button
                            key={theme}
                            type="button"
                            aria-pressed={settings.theme === theme}
                            className={`reader-theme-choice theme-${theme}${settings.theme === theme ? "is-selected" : ""}`}
                            onClick={() => changeSetting("theme", theme)}
                          >
                            {theme === "light"
                              ? "Lavender"
                              : theme === "dark"
                                ? "Midnight"
                                : theme === "sepia"
                                  ? "Sepia"
                                  : "Black"}
                          </button>
                        ),
                      )}
                    </div>
                  </fieldset>
                  <label>
                    Font family
                    <select
                      value={settings.fontFamily}
                      onChange={(event) =>
                        changeSetting(
                          "fontFamily",
                          event.target
                            .value as ReaderSettingsInput["fontFamily"],
                        )
                      }
                    >
                      <option value="literata">Literata</option>
                      <option value="inter">Inter</option>
                      <option value="lexend">Lexend</option>
                    </select>
                  </label>
                  <label>
                    Text size <span>{settings.fontSize}px</span>
                    <input
                      type="range"
                      min="14"
                      max="28"
                      value={settings.fontSize}
                      onChange={(event) =>
                        changeSetting("fontSize", Number(event.target.value))
                      }
                    />
                  </label>
                  <label>
                    Line height <span>{settings.lineHeight.toFixed(2)}</span>
                    <input
                      type="range"
                      min="1.4"
                      max="2.2"
                      step="0.05"
                      value={settings.lineHeight}
                      onChange={(event) =>
                        changeSetting("lineHeight", Number(event.target.value))
                      }
                    />
                  </label>
                  <label>
                    Paragraph spacing{" "}
                    <span>{settings.paragraphSpacing.toFixed(2)}</span>
                    <input
                      type="range"
                      min="0.6"
                      max="2.4"
                      step="0.1"
                      value={settings.paragraphSpacing}
                      onChange={(event) =>
                        changeSetting(
                          "paragraphSpacing",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                  <label>
                    Text width <span>{settings.textWidth}px</span>
                    <input
                      type="range"
                      min="520"
                      max="900"
                      step="20"
                      value={settings.textWidth}
                      onChange={(event) =>
                        changeSetting("textWidth", Number(event.target.value))
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="reader-report-link"
                    onClick={() => setPanel("report")}
                  >
                    Report this chapter
                  </button>
                </div>
              )}
              {panel === "toc" && (
                <ol className="reader-toc-list">
                  {chapterList.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={
                          item.number === activeNumber ? "location" : undefined
                        }
                        onClick={() => navigateToChapter(item.number)}
                      >
                        <span>Chapter {item.number}</span>
                        <strong>{item.title}</strong>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              {panel === "comments" && (
                <div className="reader-comments">
                  <p className="reader-sheet-context">
                    Chapter {activeChapter.number}: {activeChapter.title}
                  </p>
                  {selectedComments.length ? (
                    selectedComments.map((comment) => (
                      <article className="reader-comment" key={comment.id}>
                        <div>
                          <strong>
                            {comment.displayName || comment.username}
                          </strong>
                          <span>@{comment.username}</span>
                        </div>
                        <p>{comment.body}</p>
                      </article>
                    ))
                  ) : (
                    <p className="reader-empty-note">
                      There are no whispers yet. Leave the first thoughtful
                      note.
                    </p>
                  )}
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      startTransition(async () => {
                        const result = await postReaderAction("comment", {
                          chapterId: activeChapter.id,
                          body: commentText,
                        });
                        if (result.error) showFeedback(result.error);
                        else if (result.comment) {
                          const newComment: ReaderComment = {
                            id: result.comment.id,
                            body: result.comment.body,
                            createdAt: result.comment.created_at,
                            username: result.comment.username,
                            displayName: null,
                          };
                          setMountedChapters((items) =>
                            items.map((item) =>
                              item.id === activeChapter.id
                                ? {
                                    ...item,
                                    comments: [...item.comments, newComment],
                                    commentCount: item.commentCount + 1,
                                  }
                                : item,
                            ),
                          );
                          setCommentText("");
                          showFeedback("Your whisper has been posted.");
                        }
                      });
                    }}
                  >
                    <label htmlFor="reader-comment-input">Add a whisper</label>
                    <textarea
                      id="reader-comment-input"
                      maxLength={2000}
                      value={commentText}
                      onChange={(event) => setCommentText(event.target.value)}
                      placeholder="Share a kind, thoughtful note."
                    />
                    <button
                      className="reader-primary-button"
                      type="submit"
                      disabled={pending || !commentText.trim()}
                    >
                      Post whisper
                    </button>
                  </form>
                </div>
              )}
              {panel === "bookmarks" && (
                <div className="reader-bookmark-list">
                  <button
                    type="button"
                    className="reader-primary-button"
                    onClick={() => {
                      closePanel();
                      bookmarkCurrent();
                    }}
                  >
                    Bookmark this place
                  </button>
                  {bookmarks.length ? (
                    bookmarks.map((bookmark) => (
                      <button
                        type="button"
                        className="reader-bookmark-item"
                        key={bookmark.id}
                        onClick={() => {
                          navigateToChapter(bookmark.chapterNumber);
                          window.setTimeout(() => {
                            const target =
                              rootRef.current?.querySelector<HTMLElement>(
                                `[data-reader-chapter="${bookmark.chapterNumber}"]`,
                              );
                            if (target)
                              window.scrollTo({
                                top:
                                  target.offsetTop +
                                  target.offsetHeight * bookmark.scrollPct,
                                behavior: "smooth",
                              });
                          }, 80);
                        }}
                      >
                        <span className="reader-kicker">
                          Chapter {bookmark.chapterNumber} ·{" "}
                          {Math.round(bookmark.scrollPct * 100)}%
                        </span>
                        <strong>{bookmark.title}</strong>
                      </button>
                    ))
                  ) : (
                    <p className="reader-empty-note">
                      Saved places will appear here.
                    </p>
                  )}
                </div>
              )}
              {panel === "report" && (
                <form
                  className="reader-report-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    startTransition(async () => {
                      const result = await postReaderAction("report", {
                        chapterId: activeChapter.id,
                        reason: reportReason,
                        note: reportNote,
                      });
                      showFeedback(
                        result.error ??
                          result.success ??
                          "Your report was sent.",
                      );
                      if (!result.error) closePanel();
                    });
                  }}
                >
                  <p>
                    Reports are reviewed by the moderation team. Choose the
                    closest reason and add context if useful.
                  </p>
                  <label>
                    Reason
                    <select
                      value={reportReason}
                      onChange={(event) => setReportReason(event.target.value)}
                    >
                      <option value="copyright">Copyright concern</option>
                      <option value="sexual_minors">
                        Sexual content involving minors
                      </option>
                      <option value="sexual_content">Sexual content</option>
                      <option value="hate">Hate speech</option>
                      <option value="harassment">Harassment</option>
                      <option value="spam">Spam</option>
                      <option value="violence">Incitement to violence</option>
                      <option value="other">Other concern</option>
                    </select>
                  </label>
                  <label>
                    Additional details{" "}
                    <textarea
                      maxLength={1000}
                      value={reportNote}
                      onChange={(event) => setReportNote(event.target.value)}
                    />
                  </label>
                  <button
                    className="reader-primary-button"
                    type="submit"
                    disabled={pending}
                  >
                    Send report
                  </button>
                </form>
              )}
            </div>
            <button
              type="button"
              className="reader-sheet-close"
              onClick={closePanel}
            >
              Close <ChevronDown size={16} />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
