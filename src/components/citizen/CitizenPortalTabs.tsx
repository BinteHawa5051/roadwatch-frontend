"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Camera, Search, Video } from "lucide-react";
import { ImageReportForm } from "@/components/citizen/ImageReportForm";
import { TicketTracker } from "@/components/citizen/TicketTracker";
import { VideoReportForm } from "@/components/citizen/VideoReportForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type CitizenTab = "report" | "track" | "video";

function resolveTab(rawTab: string | null): CitizenTab {
  if (rawTab === "track") return "track";
  if (rawTab === "video") return "video";
  return "report";
}

export function CitizenPortalTabs() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeTab = resolveTab(searchParams.get("tab"));
  const initialQuery = searchParams.get("q") ?? undefined;

  function handleTabChange(nextValue: unknown) {
    if (
      nextValue !== "report" &&
      nextValue !== "track" &&
      nextValue !== "video"
    ) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextValue);
    if (nextValue !== "track") {
      params.delete("q");
    }
    router.replace(`/citizen?${params.toString()}`, { scroll: false });
  }

  function handleTrackTicket(ticketCode: string) {
    const encoded = encodeURIComponent(ticketCode);
    router.push(`/citizen?tab=track&q=${encoded}`);
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="space-y-6"
    >
      <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-slate-200/70 p-1 sm:w-fit">
        <TabsTrigger
          value="report"
          className="flex-none gap-1.5 px-3 py-2 text-xs sm:text-sm"
        >
          <Camera className="size-3.5" />
          <span>Report Road Damage</span>
        </TabsTrigger>

        <TabsTrigger
          value="track"
          className="flex-none gap-1.5 px-3 py-2 text-xs sm:text-sm"
        >
          <Search className="size-3.5" />
          <span>Track My Report</span>
        </TabsTrigger>

        <TabsTrigger
          value="video"
          className="flex-none gap-1.5 px-3 py-2 text-xs sm:text-sm"
        >
          <Video className="size-3.5" />
          <span>Video Inspection</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="report" className="mt-0">
        <ImageReportForm onTrackTicket={handleTrackTicket} />
      </TabsContent>

      <TabsContent value="track" className="mt-0">
        <TicketTracker initialQuery={initialQuery} />
      </TabsContent>

      <TabsContent value="video" className="mt-0">
        <VideoReportForm onTrackTicket={handleTrackTicket} />
      </TabsContent>
    </Tabs>
  );
}
