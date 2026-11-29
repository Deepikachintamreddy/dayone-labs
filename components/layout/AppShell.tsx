"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { HeaderBar } from "./HeaderBar";
import { JourneyStepper } from "./JourneyStepper";
import { DemoModeBanner } from "./DemoModeBanner";
import { PyodidePreloader } from "@/components/providers/PyodidePreloader";
import { PromotionWatcher } from "@/components/growth/PromotionModal";
import { TicketDrawer } from "@/components/ticket/TicketDrawer";
import { EvaluatorTour } from "@/components/tour/EvaluatorTour";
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
      <PromotionWatcher />
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <HeaderBar onOpenMobile={() => setMobileOpen(true)} />
        <JourneyStepper />
        <DemoModeBanner />

        <div className="flex flex-1 min-w-0">
          <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl">{children}</div>
          </main>

          {openTicketId && (
            <TicketDrawer
              ticketId={openTicketId}
              onClose={() => setOpenTicketId(null)}
            />
          )}
        </div>
      </div>
      <EvaluatorTour />
    </div>
  );
}
