import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode, InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import Link from "next/link";

export function GlassCard({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`glass ${className}`} {...props} />;
}

export function GlassOrb({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`glass-orb orb-drift ${className}`} />;
}

type GlowButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "glass" | "ghost";
  loading?: boolean;
  href?: string;
};

export function GlowButton({
  children,
  variant = "primary",
  loading,
  href,
  className = "",
  ...props
}: GlowButtonProps) {
  const styles =
    variant === "primary"
      ? "border-white/40 bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] text-white shadow-[var(--glow-primary)]"
      : variant === "glass"
        ? "glass text-[var(--text)]"
        : "bg-transparent text-[var(--text-soft)]";
  const content = loading ? "Loading..." : children;
  if (href) {
    return (
      <Link className={`inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-sm font-semibold transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 active:scale-[.98] ${styles} ${className}`} href={href}>
        {content}
      </Link>
    );
  }
  return (
    <button className={`inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-sm font-semibold transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 ${styles} ${className}`} disabled={loading || props.disabled} {...props}>
      {content}
    </button>
  );
}

export function Chip({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return <span className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[13px] ${active ? "border-[rgba(164,123,255,.55)] bg-[rgba(164,123,255,.22)] shadow-[0_0_20px_rgba(140,90,255,.35)]" : "border-[var(--glass-border)] bg-white/5"}`}>{children}</span>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="progress-bar" role="progressbar" aria-label={label ?? "Progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function ProgressRing({ value, size = 96, label = "Progress" }: { value: number; size?: number; label?: string }) {
  return (
    <div className="progress-ring relative grid place-items-center" style={{ width: size, height: size, "--progress": `${value}%` } as CSSProperties} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span className="relative z-10 text-sm font-semibold">{value}%</span>
    </div>
  );
}

export function BookCover({ title, className = "" }: { title: string; className?: string }) {
  const hash = [...title].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const palettes = [
    ["#25104e", "#9b68df", "#d6b0ff"],
    ["#171044", "#5b42ae", "#a47bff"],
    ["#32124d", "#7650a4", "#ffd98a"],
  ];
  const palette = palettes[hash % palettes.length];
  return (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-[var(--radius-cover)] border border-[#ffd98a]/70 shadow-[0_16px_40px_rgba(124,77,255,.38)] ${className}`} style={{ background: `linear-gradient(145deg, ${palette[0]}, ${palette[1]} 62%, ${palette[2]})` }}>
      <div className="absolute inset-x-3 bottom-5 text-center font-[family-name:var(--font-playfair)] text-lg font-semibold leading-tight text-white">{title}</div>
    </div>
  );
}

export function BookCard({ title, author }: { title: string; author: string }) {
  return (
    <article className="glass-solid min-w-0 p-3">
      <BookCover title={title} />
      <h3 className="mt-3 truncate font-[family-name:var(--font-playfair)] text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-xs text-[var(--text-muted)]">{author}</p>
    </article>
  );
}

export function QuoteBlock({ children }: { children: ReactNode }) {
  return <blockquote className="rounded-[28px] border border-[rgba(255,217,138,.32)] bg-[rgba(255,217,138,.10)] p-5 font-[family-name:var(--font-playfair)] italic">{children}</blockquote>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--text-muted)]">{children}</p>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-2xl bg-white/10 ${className}`} />;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <div className="glass px-6 py-10 text-center">
      <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">{description}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}

export function Avatar({ name, src }: { name: string; src?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="size-11 rounded-full border border-white/20 object-cover" src={src} alt={name} />
  ) : (
    <div className="grid size-11 place-items-center rounded-full border border-white/20 bg-[rgba(124,77,255,.35)] text-sm font-semibold" aria-label={name}>{name.slice(0, 2).toUpperCase()}</div>
  );
}

export function GlassInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...inputProps } = props;
  return <input className={`min-h-11 w-full rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none ${className}`} {...inputProps} />;
}

export function GlassTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = "", ...textareaProps } = props;
  return <textarea className={`min-h-28 w-full resize-y rounded-[28px] border border-[var(--glass-border)] bg-white/5 p-4 text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none ${className}`} {...textareaProps} />;
}
