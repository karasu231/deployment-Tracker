import { useParams, Link, useLocation } from "wouter";
import { useGetMember, useDeleteMember, getGetMemberQueryKey, getListMembersQueryKey, getGetMemberStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, Mail, Phone, Calendar, User, Trash2, ShieldAlert, Building2, Star } from "lucide-react";
import { QRCodeDisplay } from "@/components/qr-code-display";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

const orgColors: Record<string, string> = {
  UERSC: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  DRRRC: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  BOTH: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

const roleColors: Record<string, string> = {
  Commander: "bg-red-500/15 text-red-400 border-red-500/30",
  "Operations Chief": "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  "Logistics Officer": "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  Secretary: "bg-green-500/15 text-green-400 border-green-500/30",
};

export default function MemberDetail() {
  const params = useParams();
  const id = params.id ? parseInt(params.id, 10) : 0;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: member, isLoading, isError } = useGetMember(id, {
    query: {
      enabled: !!id,
      queryKey: getGetMemberQueryKey(id)
    }
  });

  const deleteMember = useDeleteMember();

  const handleDelete = () => {
    deleteMember.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Member deleted" });
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMemberStatsQueryKey() });
        setLocation("/members");
      },
      onError: () => {
        toast({ title: "Error deleting member", variant: "destructive" });
      }
    });
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 px-4">
        <ShieldAlert className="h-12 w-12 text-destructive" />
        <h2 className="text-2xl font-bold">Member Not Found</h2>
        <p className="text-muted-foreground">The requested membership record does not exist or has been deleted.</p>
        <Link href="/members">
          <Button>Return to Directory</Button>
        </Link>
      </div>
    );
  }

  if (isLoading || !member) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto px-2">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-md" />
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-2">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/members">
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{member.name}</h1>
              <Badge variant={member.membershipType === 'vip' ? 'default' : member.membershipType === 'premium' ? 'secondary' : 'outline'} className="uppercase">
                {member.membershipType}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm font-mono mt-1">ID: {member.id} &bull; Registered {format(new Date(member.createdAt), 'MMM d, yyyy')}</p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" className="w-full sm:w-auto">
              <Trash2 className="mr-2 h-4 w-4" />
              Revoke Access
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Revoke Membership?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete {member.name}'s membership record and invalidate their QR code. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Revoke Access
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Organization & Role badges */}
      <div className="flex flex-wrap gap-2">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${orgColors[member.organization] || orgColors["UERSC"]}`}>
          <Building2 size={12} />
          {member.organization}
        </span>
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${roleColors[member.memberRole] || ""}`}>
          <Star size={12} />
          {member.memberRole}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-5 w-5 text-muted-foreground" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Email Address</div>
                  <div className="text-muted-foreground break-all">{member.email}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Phone Number</div>
                  <div className="text-muted-foreground">{member.phone || 'Not provided'}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Organization</div>
                  <div className="text-muted-foreground">{member.organization}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Star className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Role / Position</div>
                  <div className="text-muted-foreground">{member.memberRole}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">Registration Date</div>
                  <div className="text-muted-foreground">{format(new Date(member.createdAt), 'PPpp')}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {member.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Staff Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-wrap">{member.notes}</p>
              </CardContent>
            </Card>
          )}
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
