"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Briefcase,
  Compass,
  FileSearch,
  FolderKanban,
  Hash,
  LayoutDashboard,
  MessageSquareHeart,
  Mic,
  RefreshCw,
  Settings,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CHANNELS = [
  { id: "welcome", label: "welcome", href: "/channels/welcome" },
  { id: "my-team", label: "my-team", href: "/channels/my-team" },
  { id: "standup", label: "standup", href: "/channels/standup" },
  { id: "kudos", label: "kudos", href: "/channels/kudos" },
] as const;

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Explore", href: "/explore", icon: Compass },
  { label: "Rotation", href: "/rotation", icon: RefreshCw },
  { label: "Review", href: "/review", icon: UserCheck },
  { label: "Board", href: "/board", icon: FolderKanban },
  { label: "Projects", href: "/projects", icon: Briefcase },
  { label: "Interview", href: "/interview", icon: Mic },
  { label: "Ask Riya", href: "/riya", icon: MessageSquareHeart },
  { label: "JD Check", href: "/jd-check", icon: FileSearch },
  { label: "Profile", href: "/profile", icon: Award },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();

  const content = (
    <div className="flex h-full flex-col bg-[#141518] text-zinc-300 w-60 border-r border-zinc-800/80">
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3.5">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 text-white font-semibold tracking-tight"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 font-mono text-xs font-bold text-white">
            D1
          </span>
          <div>
            <div className="text-sm font-semibold leading-none tracking-tight">DayOne Labs</div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Engineering
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
        <div>
          <div className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Workspace
          </div>
          <nav aria-label="Primary workspace navigation" className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-white/[0.09] text-white border-l-2 border-indigo-400"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", active ? "text-indigo-400" : "text-zinc-500")} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Channels
          </div>
          <nav aria-label="Team channels" className="space-y-0.5">
            {CHANNELS.map((ch) => {
              const active = pathname === ch.href;
              return (
                <Link
                  key={ch.id}
                  href={ch.href}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2.5 py-1.5 font-mono text-[12px] transition-colors",
                    active
                      ? "bg-white/[0.09] font-medium text-white border-l-2 border-indigo-400"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  )}
                >
                  <Hash className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                  <span>{ch.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-zinc-800/80 px-3.5 py-3 font-mono text-[10px] leading-relaxed text-zinc-500">
        DayOne Labs Simulation
        <br />
        Meera · Arjun · Riya
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
