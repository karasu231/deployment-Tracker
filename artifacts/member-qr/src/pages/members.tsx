import { useState } from "react";
import { useListMembers, useDeleteMember, getListMembersQueryKey, getGetMemberStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Trash2, SlidersHorizontal, UserPlus, Building2 } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";

const orgColors: Record<string, string> = {
  UERSC: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  DRRRC: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  BOTH: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export default function Members() {
  const { data: members, isLoading } = useListMembers();
  const deleteMember = useDeleteMember();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [orgFilter, setOrgFilter] = useState("all");

  const handleDelete = (id: number) => {
    deleteMember.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Member deleted" });
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMemberStatsQueryKey() });
      },
      onError: () => toast({ title: "Error", description: "Failed to delete member.", variant: "destructive" })
    });
  };

  const filteredMembers = members?.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || (m.phone?.includes(search) ?? false);
    const matchTier = tierFilter === "all" || m.membershipType === tierFilter;
    const matchOrg = orgFilter === "all" || m.organization === orgFilter;
    return matchSearch && matchTier && matchOrg;
  }) || [];

  const DeleteDialog = ({ id, name }: { id: number; name: string }) => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0">
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke Membership?</AlertDialogTitle>
          <AlertDialogDescription>
            Permanently deletes {name}'s record and invalidates their QR code.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => handleDelete(id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Revoke Access
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Directory</h1>
        <Link href="/members/new">
          <Button className="w-full sm:w-auto">
            <UserPlus className="mr-2 h-4 w-4" />Register Member
          </Button>
        </Link>
      </div>

      <Card className="p-3 sm:p-4 flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, email, or phone..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2 flex-1">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground shrink-0" />
            <Select value={tierFilter} onValueChange={setTierFilter}>
              <SelectTrigger className="flex-1"><SelectValue placeholder="All Tiers" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
                <SelectItem value="basic">Basic</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 flex-1">
            <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
            <Select value={orgFilter} onValueChange={setOrgFilter}>
              <SelectTrigger className="flex-1"><SelectValue placeholder="All Orgs" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Organizations</SelectItem>
                <SelectItem value="UERSC">UERSC</SelectItem>
                <SelectItem value="DRRRC">DRRRC</SelectItem>
                <SelectItem value="BOTH">BOTH</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Mobile card list */}
      <div className="sm:hidden space-y-3">
        {isLoading ? (
          <p className="text-center text-muted-foreground py-8">Loading...</p>
        ) : filteredMembers.length > 0 ? filteredMembers.map(m => (
          <Card key={m.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold">{m.name}</div>
                <div className="text-xs text-muted-foreground">ID: {m.id}</div>
              </div>
              <Badge variant={m.membershipType === 'vip' ? 'default' : m.membershipType === 'premium' ? 'secondary' : 'outline'} className="uppercase text-[10px] shrink-0">
                {m.membershipType}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground truncate">{m.email}</div>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${orgColors[m.organization] || orgColors["UERSC"]}`}>
              <Building2 size={10} />{m.organization}
            </span>
            <div className="flex gap-2 pt-1">
              <Link href={`/members/${m.id}`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full">View</Button>
              </Link>
              <DeleteDialog id={m.id} name={m.name} />
            </div>
          </Card>
        )) : (
          <p className="text-center text-muted-foreground py-8">No members found.</p>
        )}
      </div>

      {/* Desktop table */}
      <Card className="hidden sm:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium">Organization</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Tier</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading directory...</td></tr>
              ) : filteredMembers.length > 0 ? filteredMembers.map(m => (
                <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium">{m.name}</div>
                    <div className="text-xs text-muted-foreground">ID: {m.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${orgColors[m.organization] || orgColors["UERSC"]}`}>
                      <Building2 size={9} />{m.organization}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="max-w-[180px] truncate">{m.email}</div>
                    {m.phone && <div className="text-muted-foreground text-xs">{m.phone}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={m.membershipType === 'vip' ? 'default' : m.membershipType === 'premium' ? 'secondary' : 'outline'} className="uppercase text-[10px]">
                      {m.membershipType}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{format(new Date(m.createdAt), 'MMM d, yyyy')}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/members/${m.id}`}><Button variant="ghost" size="sm">View</Button></Link>
                      <DeleteDialog id={m.id} name={m.name} />
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No members found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
