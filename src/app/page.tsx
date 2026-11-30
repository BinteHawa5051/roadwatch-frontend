import Link from "next/link";
import { ArrowRight, ShieldCheck, Users } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 sm:px-6 lg:py-16">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          RoadWatch Portal Gateway
        </h1>
        <p className="mx-auto max-w-2xl text-sm text-slate-600 sm:text-base">
          Select a workspace below to submit and track road damage reports or
          manage municipal repair priorities.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Link href="/citizen" className="group block">
          <Card className="h-full border-slate-200 bg-white transition-all group-hover:border-slate-300 group-hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                <Users className="size-5" />
              </div>
              <CardTitle className="flex items-center justify-between text-lg text-slate-900">
                <span>Citizen Portal</span>
                <ArrowRight className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-900" />
              </CardTitle>
              <CardDescription>
                Report road damage with photos and location, and track repair
                ticket status.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-xs font-medium text-slate-700 group-hover:underline">
                Open Citizen Portal
              </span>
            </CardContent>
          </Card>
        </Link>

        <Link href="/authority" className="group block">
          <Card className="h-full border-slate-200 bg-white transition-all group-hover:border-slate-300 group-hover:shadow-md">
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                <ShieldCheck className="size-5" />
              </div>
              <CardTitle className="flex items-center justify-between text-lg text-slate-900">
                <span>Authority Dashboard</span>
                <ArrowRight className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-900" />
              </CardTitle>
              <CardDescription>
                Inspect severity analytics, prioritize critical repairs, and
                update ticket progress.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-xs font-medium text-slate-700 group-hover:underline">
                Open Authority Dashboard
              </span>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
