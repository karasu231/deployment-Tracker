import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useGetMember, useDeleteMember, getGetMemberQueryKey, getListMembersQueryKey, getGetMemberStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, Mail, Phone, Calendar, User, Trash2, ShieldAlert, Pencil, Check, X } from "lucide-react";
import { QRCodeDisplay } from "@/components/qr-code-display";
import { OrgBadge } from "@/components/org-badge";
import { format } from "date-fns";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

export default function MemberDetail() {
  const params = useParams();
  const id = params.id ? parseInt(params.id, 10) : 0;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: member, isLoading, isError } = useGetMember(id, {
    query: { enabled: !!id, queryKey: getGetMemberQueryKey(id) }
  });

  const deleteMember = useDeleteMember();

  // Inline edit state for Unit
  const [editingUnit, setEditingUnit] = useState(false);
  const [unitValue, setUnitValue] = useState("");
  const [unitSaving, setUnitSaving] = useState(false);

  const startEditUnit = () => {
    setUnitValue(member?.unit ?? "");
    setEditingUnit(true);
  };

  const saveUnit = async () => {
    if (!member) return;
    setUnitSaving(true);
    try {
      const res = await fetch(`/api/members/${member.id}/unit`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ unit: unitValue.trim() || null }),
      });
      if (!res.ok) throw new Error("Failed to update unit");
      toast({ title: "Unit updated" });
      queryClient.invalidateQueries({ queryKey: getGetMemberQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
    } catch {
      toast({ title: "Failed to update unit", variant: "destructive" });
    } finally {
      setUnitSaving(false);
      setEditingUnit(false);
    }
  };

  const handleDelete = () => {
    deleteMember.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Member deleted" });
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMemberStatsQueryKey() });
        setLocation("/members");
      },
      onError: () => toast({ title: "Error deleting member", variant: "destructive" })
    });
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <ShieldAlert className="h-12 w-12 text-destructive" />
        <h2 className="text-2xl font-bold">Member Not Found</h2>
        <p className="text-muted-foreground">This record doesn't exist or was deleted.</p>
        <Link href="/members"><Button>Return to Directory</Button></Link>
      </div>
    );
  }

  if (isLoading || !member) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/members">
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0"><ChevronLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{member.name}</h1>
              <OrgBadge organization={member.organization} size="sm" />
            </div>
            <p className="text-muted-foreground text-sm font-mono mt-0.5">
              ID: {member.id} &bull; {format(new Date(member.createdAt), "MMM d, yyyy")}
            </p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" className="w-full sm:w-auto">
              <Trash2 className="mr-2 h-4 w-4" />Remove Member
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Member?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes {member.name}'s record and invalidates their QR code.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="md:col-span-2 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-5 w-5 text-muted-foreground" />Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Email</div>
                  <div className="text-muted-foreground break-all">{member.email}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Phone</div>
                  <div className="text-muted-foreground">{member.phone ?? "Not provided"}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Registered</div>
                  <div className="text-muted-foreground">{format(new Date(member.createdAt), "PPpp")}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Unit — editable */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Unit</span>
                {!editingUnit && (
                  <Button variant="ghost" size="sm" onClick={startEditUnit} className="h-7 gap-1 text-muted-foreground hover:text-foreground">
                    <Pencil className="h-3.5 w-3.5" />Edit
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {editingUnit ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={unitValue}
                    onChange={e => setUnitValue(e.target.value)}
                    placeholder="e.g. Search & Rescue, Medical…"
                    className="flex-1"
                    autoFocus
                    onKeyDown={e => { if (e.key === "Enter") saveUnit(); if (e.key === "Escape") setEditingUnit(false); }}
                  />
                  <Button size="icon" className="h-9 w-9 shrink-0" onClick={saveUnit} disabled={unitSaving}>
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={() => setEditingUnit(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <p className="text-muted-foreground">{member.unit ?? "—"}</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="overflow-hidden bg-primary/5 border-primary/20 md:sticky top-6">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-base">Access Credential</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center pb-8 pt-4">
              <QRCodeDisplay value={member.qrCode} size={180} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
