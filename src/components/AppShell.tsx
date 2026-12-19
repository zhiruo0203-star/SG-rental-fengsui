"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "看房清单" },
  { href: "/schedule", label: "看房日程" },
  { href: "/compare", label: "横向对比" },
  { href: "/import", label: "导入房源" },
  { href: "/properties/new", label: "新增" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [viewer, setViewer] = useState("");

  useEffect(() => {
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name) setViewer(data.name);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <strong>新加坡租房看房与风水分析助手</strong>
          <span>{viewer ? `${viewer} 的看房本` : "把每一套看过的房子记清楚"}</span>
        </div>
        <nav className="nav">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={pathname === link.href ? "active" : ""}>
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
      <nav className="bottom-nav">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className={pathname === link.href ? "active" : ""}>
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
