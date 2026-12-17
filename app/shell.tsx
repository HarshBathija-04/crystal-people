import type { ReactNode } from "react";
import type { Person } from "@/lib/db";
import { logout } from "./actions";

const PATHS = {
  home: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 8h6V4h-6z",
  review: "M9 4H6v16h12V4h-3M9 3h6v4H9zM9 13l2 2 4-4",
  chart: "M4 19h16M7 15l3-4 3 2 5-7",
  clock: "M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  out: "M14 4h5v16h-5M4 12h11M8 8l-4 4 4 4",
  spark: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
  alert: "M12 4l9 16H3zM12 10v4M12 17v.5",
};

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Initials on a colour that always stays the same for one person. */
export function Avatar({ name, large }: { name: string; large?: boolean }) {
  const tone = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 5;
  return (
    <span className={`avatar tone-${tone}${large ? " large" : ""}`} aria-hidden="true">
      {name.split(" ").map((w) => w[0]).join("")}
    </span>
  );
}

type Link = { href: string; label: string; icon: keyof typeof PATHS; current?: boolean };

export default function Shell({ user, links, children }: { user: Person; links: Link[]; children: ReactNode }) {
  return (
    <div className="shell">
      <aside className="side">
        <strong className="brand"><Logo /> Crystal People</strong>
        <nav aria-label="Main">
          {links.map((l) => (
            <a key={l.label} href={l.href} aria-current={l.current ? "page" : undefined}><Icon name={l.icon} /> {l.label}</a>
          ))}
        </nav>
        <div className="me">
          <Avatar name={user.name} />
          <span>{user.name}<small>{user.job}</small></span>
          <form action={logout}><button className="bare" aria-label="Sign out" title="Sign out"><Icon name="out" /></button></form>
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}

export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 28 11 16 30 4 11z" fill="#1f6feb" />
      <path d="M16 2 21 11 16 30 11 11z" fill="#7db4ff" />
      <path d="M4 11h24L16 2z" fill="#fff" fillOpacity=".35" />
    </svg>
  );
}
