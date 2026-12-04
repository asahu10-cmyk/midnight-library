import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";

const legalPages = {
  terms: "Terms of Service",
  privacy: "Privacy Policy",
  "content-policy": "Content Policy",
  dmca: "Copyright and DMCA Policy",
  "community-guidelines": "Community Guidelines",
  contact: "Contact",
} as const;

type Slug = keyof typeof legalPages;
type Props = { params: Promise<{ slug: string }> };

export const instant = false;

export function generateStaticParams() {
  return Object.keys(legalPages).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return slug in legalPages
    ? { title: `${legalPages[slug as Slug]} | Midnight Library`, robots: { index: false } }
    : { title: "Not found | Midnight Library" };
}

function renderMarkdown(markdown: string) {
  const lines = markdown
    .replace(/<!--[\s\S]*?-->/g, "")
    .split(/\r?\n/);
  const nodes: ReactNode[] = [];
  let list: string[] = [];
  let paragraph: string[] = [];
  const renderInline = (text: string, keyPrefix: string): ReactNode[] =>
    text.split(/(\[[^\]]+\]\([^)]+\)|\*\*.+?\*\*)/g).map((part, partIndex) => {
      const key = `${keyPrefix}-${partIndex}`;
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link && link[2].startsWith("/")) return <Link key={key} href={link[2]} className="underline underline-offset-4">{link[1]}</Link>;
      const bold = part.match(/^\*\*(.+)\*\*$/);
      if (bold) return <strong key={key} className="font-semibold text-[var(--text)]">{bold[1]}</strong>;
      return part;
    });
  const flushParagraph = () => {
    if (paragraph.length) {
      nodes.push(<p key={`p-${nodes.length}`} className="mt-4 text-sm leading-7 text-[var(--text-soft)]">{renderInline(paragraph.join(" "), `p-${nodes.length}`)}</p>);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      nodes.push(<ul key={`ul-${nodes.length}`} className="mt-3 list-disc space-y-2 pl-6 text-sm leading-7 text-[var(--text-soft)]">{list.map((line, index) => <li key={index}>{renderInline(line, `li-${index}`)}</li>)}</ul>);
      list = [];
    }
  };
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const Tag = heading[1].length === 1 ? "h1" : heading[1].length === 2 ? "h2" : "h3";
      nodes.push(<Tag key={`h-${index}`} className="mt-8 font-[family-name:var(--font-playfair)] text-2xl font-semibold">{heading[2]}</Tag>);
    } else if (line.startsWith("- ")) {
      flushParagraph();
      list.push(line.slice(2));
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return nodes;
}

export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  if (!(slug in legalPages)) notFound();
  const file = path.join(process.cwd(), "content", "legal", `${slug}.md`);
  const markdown = await readFile(file, "utf8");
  return (
    <AppShell mobileNavMode="flow">
      <main className="page-enter mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <article className="glass-solid rounded-[28px] p-5 sm:p-9">
          <div className="space-y-2">{renderMarkdown(markdown)}</div>
        </article>
      </main>
    </AppShell>
  );
}
