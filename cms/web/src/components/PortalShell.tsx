"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type PortalNavItem = {
  href: string;
  label: string;
  icon: IconName;
};

type IconName = "grid" | "users" | "file" | "wallet" | "chart" | "check";

type Props = {
  children: React.ReactNode;
  nav: PortalNavItem[];
  roleLabel: string;
  userName: string;
  userEmail: string;
};

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
        <path d="M16 5.5a3 3 0 0 1 0 5.8" />
        <path d="M17.5 14.5A5.5 5.5 0 0 1 21 19.5" />
      </>
    ),
    file: (
      <>
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h4" />
      </>
    ),
    wallet: (
      <>
        <rect x="3" y="6" width="18" height="14" rx="3" />
        <path d="M3 10h18" />
        <path d="M16 15h2" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    check: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <path d="m8.5 12 2.5 2.5 4.8-5" />
      </>
    ),
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

function initialsOf(name: string, email: string) {
  const source = name.trim() || email.split("@")[0] || "CMS";
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

export default function PortalShell({ children, nav, roleLabel, userName, userEmail }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const current =
    nav.find((item) => pathname === item.href) ??
    nav.find((item) => pathname.startsWith(`${item.href}/`)) ??
    nav[0];

  useEffect(() => {
    if (!open) return;

    document.body.classList.add("cms-nav-open");
    const sidebar = sidebarRef.current;
    const menuButton = menuButtonRef.current;
    const focusable = sidebar?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    focusable?.[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function onResize() {
      if (window.innerWidth >= 1024) setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.classList.remove("cms-nav-open");
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      menuButton?.focus();
    };
  }, [open]);

  async function signOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.push("/login");
      router.refresh();
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Could not sign out.");
      setSigningOut(false);
    }
  }

  const initials = initialsOf(userName, userEmail);

  return (
    <>
      <a className="cms-skip" href="#portal-content">
        Skip to content
      </a>

      <div className="cms-shell">
        <aside
          id="cms-sidebar"
          ref={sidebarRef}
          className="cms-sidebar"
          data-open={open ? "true" : "false"}
          aria-label="Portal navigation"
        >
          <Link className="cms-brand" href={nav[0]?.href ?? "/portal"}>
            <span className="cms-brand-mark" aria-hidden="true">
              A
            </span>
            <span>
              <strong>AIOU CMS</strong>
              <small>College workspace</small>
            </span>
          </Link>

          <div className="cms-nav-label">Workspace</div>
          <nav className="cms-nav">
            {nav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="cms-nav-link"
                  data-active={active ? "true" : "false"}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="cms-sidebar-foot">
            <div className="cms-user">
              <span className="cms-avatar" aria-hidden="true">
                {initials}
              </span>
              <div>
                <strong title={userName || userEmail}>{userName || userEmail}</strong>
                <span>{roleLabel}</span>
              </div>
            </div>
            {signOutError ? (
              <p role="alert" style={{ color: "#ffb4ab", fontSize: 11, margin: "0 4px 8px" }}>
                {signOutError}
              </p>
            ) : null}
            <button
              type="button"
              className="cms-signout"
              onClick={signOut}
              disabled={signingOut}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              >
                <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />
              </svg>
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </aside>

        <button
          type="button"
          className="cms-backdrop"
          data-open={open ? "true" : "false"}
          aria-label="Close navigation"
          tabIndex={open ? 0 : -1}
          onClick={() => setOpen(false)}
        />

        <div className="cms-main">
          <header className="cms-topbar">
            <button
              ref={menuButtonRef}
              type="button"
              className="cms-menu-btn"
              aria-label={open ? "Close navigation" : "Open navigation"}
              aria-controls="cms-sidebar"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {open ? (
                  <path d="m6 6 12 12M18 6 6 18" />
                ) : (
                  <>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h10" />
                  </>
                )}
              </svg>
            </button>

            <div className="cms-topbar-context">
              <span>College management</span>
              <strong>{current?.label ?? "Portal"}</strong>
            </div>

            <span className="cms-role-chip">
              <i aria-hidden="true" />
              {roleLabel}
            </span>
            <span className="cms-top-avatar" aria-hidden="true" title={userName || userEmail}>
              {initials}
            </span>
          </header>

          <main id="portal-content" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
