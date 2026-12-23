"use client";
// Announcements page: the airport's information comes in (system event or live mic), Aside routes it.
import { useTerminal } from "@/components/terminal/TerminalShell";
import { FeedPanel } from "@/components/terminal/FeedPanel";
import { AnnouncementLog } from "@/components/terminal/AnnouncementLog";
import { StatsPanel } from "@/components/terminal/StatsPanel";

export default function AnnouncementsPage() {
  const { state, post } = useTerminal();
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <FeedPanel state={state} post={post} />
        <StatsPanel state={state} />
      </div>
      <AnnouncementLog state={state} />
    </div>
  );
}
