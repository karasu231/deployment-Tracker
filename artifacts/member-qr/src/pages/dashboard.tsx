import { useGetMemberStats, useListMembers, useListEvents } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Clock, Building2, CalendarDays, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

const orgColors: Record<string, string> = {
  UERSC: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  DRRRC: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  BOTH: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetMemberStats();
  const { data: members, isLoading: membersLoading } = useListMembers();
  const { data: events } = useListEvents();

  const recentMembers = members?.slice(0, 5) ?? [];
  const upcomingEvents = events?.slice(0, 3) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Overview</h1>
        <Link href="/scan">
          <Button className="font-bold">Scan Entry</Button>
        </Link>
      </div>

      {/* Stats */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <Card key={i} className="animate-pulse h-24" />)}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Total Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground shrink-0" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl sm:text-3xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Recent (30d)</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl sm:text-3xl font-bold">{stats.recentJoins}</div>
              <p className="text-xs text-muted-foreground mt-0.5">New registrations</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Events</CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl sm:text-3xl font-bold">{events?.length ?? 0}</div>
            </CardContent>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">By Org</span>
            </div>
            <div className="space-y-1">
              {(["UERSC", "DRRRC", "BOTH"] as const).map(org => (
                <div key={org} className="flex items-center justify-between">
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${orgColors[org]}`}>{org}</span>
                  <span className="text-sm font-bold">{(stats as any)[org.toLowerCase()] ?? 0}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Recent members */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Recent Members</h2>
            <Link href="/members" className="text-sm text-primary hover:underline">View all</Link>
          </div>
          <Card>
            <div className="divide-y divide-border">
              {membersLoading ? (
                <div className="p-8 text-center text-muted-foreground">Loading…</div>
              ) : recentMembers.length > 0 ? recentMembers.map(m => (
                <div key={m.id} className="p-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                  <div className="min-w-0">
                    <Link href={`/members/${m.id}`} className="font-medium hover:text-primary transition-colors block truncate">{m.name}</Link>
                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold border mt-0.5 ${orgColors[m.organization] ?? orgColors["UERSC"]}`}>
                      {m.organization}
                    </span>
                  </div>
                  <Link href={`/members/${m.id}`}>
                    <Button variant="ghost" size="sm" className="h-7 text-xs shrink-0">View</Button>
                  </Link>
                </div>
              )) : (
                <div className="p-8 text-center text-muted-foreground">No members yet.</div>
              )}
            </div>
          </Card>
        </div>

        {/* Upcoming events */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Events</h2>
            <Link href="/events" className="text-sm text-primary hover:underline">View all</Link>
          </div>
          <Card>
            <div className="divide-y divide-border">
              {upcomingEvents.length > 0 ? upcomingEvents.map(ev => (
                <div key={ev.id} className="p-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                  <div className="min-w-0">
                    <Link href={`/events/${ev.id}`} className="font-medium hover:text-primary transition-colors block truncate">{ev.name}</Link>
                    <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <CalendarDays className="h-3 w-3" />
                      {format(new Date(ev.eventDate + "T00:00:00"), "MMM d, yyyy")} — {ev.venue}
                    </div>
                  </div>
                  <Link href={`/events/${ev.id}`}>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                </div>
              )) : (
                <div className="p-8 text-center text-muted-foreground">
                  <CalendarDays className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  No events yet.
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
