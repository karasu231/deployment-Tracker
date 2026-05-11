import { useGetMemberStats, useListMembers } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Star, ShieldCheck, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetMemberStats();
  const { data: members, isLoading: membersLoading } = useListMembers();

  const recentMembers = members?.slice(0, 5) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <Link href="/scan" className="inline-block">
          <Button variant="default" className="font-bold">Scan Entry</Button>
        </Link>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-24 bg-muted/50 rounded-t-lg" />
            </Card>
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">VIP Tier</CardTitle>
              <Star className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.vip}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Premium Tier</CardTitle>
              <ShieldCheck className="h-4 w-4 text-primary/70" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.premium}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Recent Joins</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.recentJoins}</div>
              <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold tracking-tight">Recent Registrations</h2>
          <Link href="/members" className="text-sm text-primary hover:underline">
            View all directory
          </Link>
        </div>

        <Card>
          <div className="divide-y divide-border">
            {membersLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading members...</div>
            ) : recentMembers.length > 0 ? (
              recentMembers.map(member => (
                <div key={member.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                  <div>
                    <Link href={`/members/${member.id}`} className="font-medium hover:text-primary transition-colors block">
                      {member.name}
                    </Link>
                    <div className="text-sm text-muted-foreground">{member.email}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant={member.membershipType === 'vip' ? 'default' : member.membershipType === 'premium' ? 'secondary' : 'outline'} className="uppercase text-[10px] tracking-wider">
                      {member.membershipType}
                    </Badge>
                    <Link href={`/members/${member.id}`}>
                      <Button variant="ghost" size="sm" className="h-8">View</Button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-muted-foreground">No members found.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
