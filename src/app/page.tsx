import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Cpu,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { QuickTicketLookup } from "@/components/home/QuickTicketLookup";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "1. Snap Photo & Pin GPS",
    description:
      "Citizens capture road damage photos with precise location coordinates.",
    Icon: Camera,
  },
  {
    step: "02",
    title: "2. AI Detection & 20m Clustering",
    description:
      "Computer vision classifies defects, scores severity, and groups nearby reports.",
    Icon: Cpu,
  },
  {
    step: "03",
    title: "3. Prioritized Repair",
    description:
      "Authorities dispatch crews by priority score and track repair completion.",
    Icon: Wrench,
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:gap-12 lg:py-14">
      {/* Hero Section */}
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center shadow-xs sm:px-10 sm:py-12">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5">
          <Badge
            variant="outline"
            className="border-slate-200 bg-slate-100 text-slate-700"
          >
            Civic Infrastructure Intelligence
          </Badge>

          <div className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              AI-Powered Road Damage Detection &amp; Maintenance Prioritization
            </h1>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              RoadWatch connects citizen road reports with automated AI defect
              scoring so municipal teams can prioritize critical hazards and
              keep repair status transparent.
            </p>
          </div>

          <div className="w-full pt-2">
            <QuickTicketLookup />
            <p className="mt-2 text-xs text-slate-500">
              Already submitted a report? Enter your ticket code or numeric ID
              to jump straight to its live repair status.
            </p>
          </div>
        </div>
      </section>

      {/* Portal Selection Cards */}
      <section aria-label="Portal selection" className="grid gap-6 md:grid-cols-2">
        <Card className="flex h-full flex-col justify-between border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <CardHeader className="space-y-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Users className="size-5" />
            </div>
            <div className="space-y-1.5">
              <CardTitle className="text-xl text-slate-900">
                Citizen Reporting Portal
              </CardTitle>
              <CardDescription className="text-sm leading-relaxed text-slate-600">
                Submit road damage photos with GPS coordinates, view automated
                AI detection feedback, and track municipal repair progress in
                real time.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <Link
              href="/citizen"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "w-full justify-between sm:w-auto sm:gap-3",
              )}
            >
              <span>Open Citizen Portal</span>
              <ArrowRight className="size-4" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex h-full flex-col justify-between border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <CardHeader className="space-y-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-900 ring-1 ring-slate-200">
              <ShieldCheck className="size-5" />
            </div>
            <div className="space-y-1.5">
              <CardTitle className="text-xl text-slate-900">
                Authority Command Dashboard
              </CardTitle>
              <CardDescription className="text-sm leading-relaxed text-slate-600">
                Review prioritized defect queues, explore the city-wide GIS
                damage map, inspect severity analytics, and manage repair
                assignments.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <Link
              href="/authority"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full justify-between border-slate-300 bg-white text-slate-900 hover:bg-slate-50 sm:w-auto sm:gap-3",
              )}
            >
              <span>Open Authority Dashboard</span>
              <ArrowRight className="size-4" />
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* 3-Step Pipeline Strip */}
      <section
        aria-label="How RoadWatch works"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            End-to-End Maintenance Workflow
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PIPELINE_STEPS.map(({ step, title, description, Icon }) => (
            <div
              key={step}
              className="flex items-start gap-3.5 rounded-xl border border-slate-100 bg-slate-50/80 p-4"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-800 shadow-xs ring-1 ring-slate-200">
                <Icon className="size-4" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  {title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
