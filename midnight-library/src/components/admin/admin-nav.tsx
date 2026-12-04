import Link from "next/link";

const links = [
  ["Overview", "/admin"],
  ["Reports", "/admin/reports"],
  ["Users", "/admin/users"],
  ["Featured", "/admin/featured"],
  ["DMCA", "/admin/dmca"],
] as const;

export function AdminNav() {
  return (
    <nav className="mt-6 flex flex-wrap gap-2" aria-label="Moderation sections">
      {links.map(([label, href]) => (
        <Link key={href} href={href} className="glass inline-flex min-h-11 items-center rounded-full px-4 text-sm hover:border-white/40">
          {label}
        </Link>
      ))}
    </nav>
  );
}
