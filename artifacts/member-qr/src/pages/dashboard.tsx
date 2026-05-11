import { useGetMemberStats, useListMembers } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Star, ShieldCheck, Clock, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const orgColors: Record<string, string> = {
  UERSC: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  DRRRC: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  BOTH: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetMemberStats();
  const { data: members, isLoading: membersLoading } = useListMembers();

  const recentMembers = members?.slice(0, 5) || [];

  const orgBreakdown = members ? {
    UERSC: members.filter(m => m.organization === "UERSC").length,
    DRRRC: members.filter(m => m.organization === "DRRRC").length,
    BOTH: members.filter(m => m.organization === "BOTH").length,
  } : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Overview</h1>
        <Link href="/scan">
          <Button className="font-bold">Scan Entry</Button>
        </Link>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1,2,3,4].map(i => <Card key={i} className="animate-pulse h-24" />)}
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
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">VIP</CardTitle>
              <Star className="h-4 w-4 text-primary shrink-0" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl sm:text-3xl font-bold">{stats.vip}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Premium</CardTitle>
              <ShieldCheck className="h-4 w-4 text-primary/70 shrink-0" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl sm:text-3xl font-bold">{stats.premium}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Recent</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl sm:text-3xl font-bold">{stats.recentJoins}</div>
              <p className="text-xs text-muted-foreground mt-0.5">Last 30 days</p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {orgBreakdown && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">By Organization</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {(["UERSC", "DRRRC", "BOTH"] as const).map(org => (
              <div key={org} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border ${orgColors[org]}`}>
                <div>
                  <div className="text-[10px] font-medium opacity-70">{org}</div>
                  <div className="text-2xl font-bold">{orgBreakdown[org]}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Registrations</h2>
          <Link href="/members" className="text-sm text-primary hover:underline">View all</Link>
        </div>
        <Card>
          <div className="divide-y divide-border">
            {membersLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : recentMembers.length > 0 ? recentMembers.map(m => (
              <div key={m.id} className="p-3 sm:p-4 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                <div className="min-w-0">
                  <Link href={`/members/${m.id}`} className="font-medium hover:text-primary transition-colors block truncate">{m.name}</Link>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className="text-xs text-muted-foreground truncate hidden sm:inline">{m.email}</span>
                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${orgColors[m.organization] || orgColors["UERSC"]}`}>
                      {m.organization}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={m.membershipType === 'vip' ? 'default' : m.membershipType === 'premium' ? 'secondary' : 'outline'} className="uppercase text-[10px] hidden sm:inline-flex">
                    {m.membershipType}
                  </Badge>
                  <Link href={`/members/${m.id}`}>
                    <Button variant="ghost" size="sm" className="h-7 text-xs">View</Button>
                  </Link>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-muted-foreground">No members yet.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
