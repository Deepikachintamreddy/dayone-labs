"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { HeaderBar } from "./HeaderBar";
import { JourneyStepper } from "./JourneyStepper";
import { PyodidePreloader } from "@/components/providers/PyodidePreloader";
import { useDayOneStore } from "@/lib/store";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const openTicketId = useDayOneStore((s) => s.openTicketId);
  const setOpenTicketId = useDayOneStore((s) => s.setOpenTicketId);

  const isLanding = pathname === "/";

  if (isLanding) {
    return <div className="min-h-screen bg-[#fafaf9]">{children}</div>;
  }

  return (
    <div className="flex min-h-screen bg-[#fafaf9] text-zinc-900">
      <PyodidePreloader />
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <HeaderBar onOpenMobile={() => setMobileOpen(true)} />
        <JourneyStepper />

        <div className="flex flex-1 min-w-0">
          <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl">{children}</div>
          </main>

          {openTicketId && (
            <aside
              aria-label="Ticket workspace drawer"
              className="fixed inset-y-0 right-0 z-40 w-full max-w-xl border-l border-zinc-200 bg-white shadow-xl lg:static lg:z-auto lg:shadow-none"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
                <span className="text-sm font-semibold text-zinc-900">
                  Ticket {openTicketId}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenTicketId(null)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="p-4 text-sm text-zinc-600">
                Interactive code editor and live test runner are wired in Phase 2.
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
