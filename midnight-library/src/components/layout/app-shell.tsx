import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, Compass, Library, PenLine, User } from "lucide-react";
import { GlassOrb } from "@/components/glass/primitives";
import { NotificationBell } from "@/components/layout/notification-bell";
import { StreakChip } from "@/components/layout/streak-chip";

export function AppShell({
  children,
  mobileNavMode = "fixed",
}: {
  children: ReactNode;
  mobileNavMode?: "fixed" | "flow";
}) {
  const isFixedNav = mobileNavMode === "fixed";
  return (
    <div className={`relative min-h-screen overflow-x-hidden ${isFixedNav ? "pb-28 md:pb-8" : "pb-8"}`}>
      <GlassOrb className="-left-10 top-28 size-24 opacity-70" />
      <GlassOrb className="-right-8 top-40 size-32 opacity-60" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="font-[family-name:var(--font-playfair)] text-xl font-semibold" aria-label="Midnight Library home">Midnight</Link>
        <nav className="glass hidden min-h-14 items-center gap-1 rounded-full px-2 md:flex" aria-label="Main navigation">
          {["Explore", "Library", "Studio", "Chronicles"].map((item, index) => (
            <Link key={item} href={index === 0 ? "/browse" : index === 1 ? "/library" : index === 2 ? "/studio" : "/stats"} className={`min-h-11 rounded-full px-4 py-3 text-sm ${index === 0 ? "bg-[rgba(164,123,255,.22)] shadow-[0_0_20px_rgba(140,90,255,.35)]" : ""}`}>{item}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <StreakChip />
        </div>
      </header>
      {children}
      <nav className={`glass flex w-[calc(100%-32px)] max-w-md items-center justify-around rounded-full px-2 py-2 md:hidden ${isFixedNav ? "fixed bottom-[calc(16px+env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2" : "relative mx-auto my-6"}`} aria-label="Mobile navigation">
        {[
          [BookOpen, "Home", "/"],
          [Compass, "Explore", "/browse"],
          [Library, "Library", "/library"],
          [PenLine, "Write", "/studio"],
          [User, "Profile", "/settings"],
        ].map(([Icon, label, href]) => {
          const NavIcon = Icon as typeof BookOpen;
          return <Link key={String(label)} href={String(href)} className="flex min-h-11 min-w-11 flex-col items-center justify-center rounded-full text-[10px]" aria-label={String(label)}><NavIcon size={18} /><span>{String(label)}</span></Link>;
        })}
      </nav>
      <footer className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
        <span className="font-[family-name:var(--font-playfair)]">Midnight Library</span>
        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legal">
          {[["Terms", "terms"], ["Privacy", "privacy"], ["Content policy", "content-policy"], ["DMCA", "dmca"], ["Community", "community-guidelines"], ["Contact", "contact"]].map(([label, slug]) => (
            <Link key={slug} href={`/legal/${slug}`} className="min-h-9 inline-flex items-center hover:text-[var(--text-soft)] hover:underline">{label}</Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}
