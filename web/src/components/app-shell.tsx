"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChartGantt,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  DoorOpen,
  FileImage,
  Home,
  Layers,
  Menu,
  NotebookPen,
  Package,
  PlusCircle,
  Settings,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProjectSwitcher } from "@/components/project-switcher";
import { OnboardingTour } from "@/components/onboarding-tour";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const SIDEBAR_KEY = "decorate-sidebar-collapsed";

const desktopNav = [
  { href: "/app", label: "概览", icon: Home, tour: "nav-home" },
  { href: "/app/rooms", label: "房间", icon: DoorOpen, tour: "nav-rooms" },
  { href: "/app/budget", label: "预算", icon: Wallet, tour: "nav-budget" },
  { href: "/app/expenses", label: "支出", icon: ClipboardList, tour: "nav-expenses" },
  { href: "/app/procurement", label: "采购", icon: Package, tour: "nav-procurement" },
  { href: "/app/phases", label: "工序", icon: Layers, tour: "nav-phases" },
  { href: "/app/gantt", label: "甘特图", icon: ChartGantt, tour: "nav-gantt" },
  { href: "/app/inspections", label: "验收", icon: ClipboardCheck, tour: "nav-inspections" },
  { href: "/app/logs", label: "日志", icon: NotebookPen, tour: "nav-logs" },
  { href: "/app/drawings", label: "图纸", icon: FileImage, tour: "nav-drawings" },
  { href: "/app/notifications", label: "通知", icon: Bell, tour: "nav-notifications" },
  { href: "/app/settings", label: "设置", icon: Settings, tour: "nav-settings" },
];

const mobileNav = [
  { href: "/app", label: "概览", icon: Home },
  { href: "/app/procurement", label: "采购", icon: Package },
  { href: "/app/expenses/new", label: "记一笔", icon: PlusCircle, accent: true },
  { href: "/app/notifications", label: "通知", icon: Bell },
];

export function AppShell({
  children,
  unreadCount = 0,
  projects = [],
  activeProjectId = "",
  showOnboarding = false,
}: {
  children: React.ReactNode;
  unreadCount?: number;
  projects?: Array<{ id: string; name: string; role: string }>;
  activeProjectId?: string;
  showOnboarding?: boolean;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      // Keep sidebar expanded while guiding so targets are visible
      if (showOnboarding) {
        setCollapsed(false);
        localStorage.setItem(SIDEBAR_KEY, "0");
        return;
      }
      setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "1");
    } catch {
      // ignore
    }
  }, [showOnboarding]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  function isActive(href: string) {
    return (
      pathname === href ||
      (href !== "/app" && pathname.startsWith(href))
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <OnboardingTour enabled={showOnboarding} />
      {/* Desktop sidebar — flush left, collapsible */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex",
          collapsed ? "w-14" : "w-44",
        )}
      >
        <div
          className={cn(
            "flex h-full flex-col py-5",
            collapsed ? "px-2" : "px-3",
          )}
        >
          <div className={cn("mb-5", collapsed ? "px-1" : "px-2")}>
            {!collapsed ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                  Decorate
                </p>
                <h1 className="text-xl font-bold text-slate-900">装修管家</h1>
                <div className="mt-3">
                  <ProjectSwitcher
                    projects={projects}
                    activeProjectId={activeProjectId}
                  />
                </div>
              </>
            ) : (
              <p
                className="truncate text-center text-xs font-bold text-teal-600"
                title="装修管家"
              >
                D
              </p>
            )}
          </div>

          <nav className="flex-1 space-y-0.5 overflow-y-auto">
            {desktopNav.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-tour={item.tour}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "relative flex cursor-pointer items-center rounded-lg text-sm font-medium transition-colors duration-200",
                    collapsed
                      ? "justify-center px-2 py-2.5"
                      : "gap-3 px-3 py-2.5",
                    active
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="truncate">{item.label}</span>
                      {item.href === "/app/notifications" && unreadCount > 0 && (
                        <span className="ml-auto rounded-full bg-orange-500 px-2 py-0.5 text-xs text-white">
                          {unreadCount}
                        </span>
                      )}
                    </>
                  )}
                  {collapsed &&
                    item.href === "/app/notifications" &&
                    unreadCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange-500" />
                    )}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={toggleCollapsed}
            data-tour="sidebar-collapse"
            className="mt-3 flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50"
            title={collapsed ? "展开菜单" : "收起菜单"}
            aria-label={collapsed ? "展开菜单" : "收起菜单"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-teal-600">Decorate</p>
              <ProjectSwitcher
                projects={projects}
                activeProjectId={activeProjectId}
              />
            </div>
            <Link
              href="/app/notifications"
              className="relative cursor-pointer rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-orange-500" />
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 lg:px-8 lg:pb-8">
          {children}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white lg:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-5 px-1 py-2">
            {mobileNav.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-medium transition-colors duration-200",
                    item.accent
                      ? "text-orange-600"
                      : active
                        ? "text-teal-700"
                        : "text-slate-500",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-6 w-6",
                      item.accent && "text-orange-500",
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-medium text-slate-500 transition-colors",
                  menuOpen && "text-teal-700",
                )}
              >
                <Menu className="h-6 w-6" />
                <span>更多</span>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="max-h-[80vh] overflow-y-auto rounded-t-2xl"
              >
                <SheetHeader>
                  <SheetTitle className="text-slate-900">全部功能</SheetTitle>
                </SheetHeader>
                <div className="grid grid-cols-4 gap-3 px-4 pb-6">
                  {desktopNav
                    .filter(
                      (item) =>
                        !mobileNav.some((mobile) => mobile.href === item.href),
                    )
                    .map((item) => {
                      const active = isActive(item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className={cn(
                            "flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-medium transition-colors",
                            active
                              ? "border-teal-200 bg-teal-50 text-teal-700"
                              : "border-slate-200 bg-white text-slate-600",
                          )}
                        >
                          <Icon className="h-6 w-6" />
                          <span>{item.label}</span>
                          {item.href === "/app/notifications" &&
                            unreadCount > 0 && (
                              <span className="rounded-full bg-orange-500 px-1.5 text-[10px] text-white">
                                {unreadCount}
                              </span>
                            )}
                        </Link>
                      );
                    })}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </div>
    </div>
  );
}
