"use client";

import Link from "next/link";
import { Bot, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@crm-pro-ai/ui/button";
import { cn } from "@crm-pro-ai/ui/utils";
import { navigationForRole, NAV_GROUP_LABELS } from "@/lib/navigation/main-nav";

export function DesktopNavigation({
  organizationName,
  role
}: {
  organizationName: string;
  role: string;
}) {
  const pathname = usePathname();
  const nav = navigationForRole(role);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
      <Link href="/inbox" className="flex h-16 shrink-0 items-center gap-2 border-b px-5">
        <Bot className="size-5 text-primary" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">CRM PRO AI</p>
          <p className="truncate text-xs text-muted-foreground">{organizationName}</p>
        </div>
      </Link>
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        <NavItems nav={nav} pathname={pathname} />
      </nav>
    </aside>
  );
}

export function MobileNavigation({ role }: { role: string }) {
  const pathname = usePathname();
  const nav = navigationForRole(role);

  return (
    <details className="relative lg:hidden">
      <summary
        className="inline-flex size-10 cursor-pointer list-none items-center justify-center rounded-md border bg-background hover:bg-muted"
        aria-label="Abrir navegacion"
      >
        <Menu className="size-5" />
      </summary>
      <nav className="absolute left-0 top-12 z-50 w-72 border bg-card p-2 shadow-lg max-h-[calc(100dvh-4rem)] overflow-y-auto">
        <NavItems nav={nav} pathname={pathname} compact />
      </nav>
    </details>
  );
}

type NavItem = ReturnType<typeof navigationForRole>[number];

function NavItems({
  nav,
  pathname,
  compact = false,
}: {
  nav: readonly NavItem[];
  pathname: string;
  compact?: boolean;
}) {
  return (
    <>
      {nav.map((item, index) => {
        const prevGroup = index > 0 ? nav[index - 1].group : null;
        const isGroupStart = item.group !== prevGroup;
        const groupLabel = NAV_GROUP_LABELS[item.group];

        return (
          <div key={item.href}>
            {isGroupStart && (
              <div className={cn("px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60", index === 0 ? "pb-1 pt-0.5" : "pb-1 pt-4")}>
                {groupLabel}
              </div>
            )}
            {compact ? (
              <Link
                href={item.href}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-md px-3 text-sm hover:bg-muted",
                  isCurrentPath(pathname, item.href) && "bg-muted font-medium",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            ) : (
              <Button
                asChild
                variant="ghost"
                className={cn(
                  "w-full justify-start h-9",
                  isCurrentPath(pathname, item.href) && "bg-muted text-foreground",
                )}
              >
                <Link href={item.href}>
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              </Button>
            )}
          </div>
        );
      })}
    </>
  );
}

function isCurrentPath(pathname: string, href: string) {
  return pathname === href || (href !== "/inbox" && pathname.startsWith(`${href}/`));
}
