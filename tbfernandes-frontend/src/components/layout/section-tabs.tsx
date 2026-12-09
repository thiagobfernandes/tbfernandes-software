"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  arrangeNavigation,
  useSidebarPrefs,
} from "@/components/layout/sidebar-state";
import { findActiveNav } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";

export function useSectionPages() {
  const pathname = usePathname();
  const [prefs] = useSidebarPrefs();
  const match = findActiveNav(pathname);
  if (!match?.group) return undefined;
  const entry = arrangeNavigation(prefs).visible.find(
    (candidate) =>
      candidate.type === "group" &&
      candidate.group.title === match.group!.title,
  );
  const pages = (
    entry?.type === "group" ? entry.items : match.group.items
  ).filter((item) => !item.soon);
  return pages.length > 1
    ? { title: match.group.title, pages, active: match.item.href }
    : undefined;
}

export function SectionTabs() {
  const section = useSectionPages();
  const present = section !== undefined;

  useEffect(() => {
    const root = document.documentElement;
    if (present) root.dataset.sectionTabs = "true";
    else delete root.dataset.sectionTabs;
    return () => {
      delete root.dataset.sectionTabs;
    };
  }, [present]);

  if (!section) return null;
  return (
    <nav
      aria-label={`Páginas de ${section.title}`}
      className="flex h-10 shrink-0 [scrollbar-width:none] items-end gap-1 overflow-x-auto px-3 md:px-4"
    >
      {section.pages.map((page) => {
        const active = page.href === section.active;
        return (
          <Link
            key={page.href}
            href={page.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-9 shrink-0 items-center gap-2 rounded-t-md px-3 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
              active &&
                "font-medium text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary",
            )}
          >
            <page.icon
              aria-hidden
              className={cn("size-4", active && "text-primary")}
            />
            {page.title}
          </Link>
        );
      })}
    </nav>
  );
}
