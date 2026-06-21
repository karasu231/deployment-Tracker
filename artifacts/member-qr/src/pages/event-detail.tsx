import { useState } from "react";
import { useParams, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetEvent,
  useListDuties,
  useCreateDuty,
  useDeleteDuty,
  useSwapDuty,
  useListAttendance,
  useListMembers,
  getGetEventQueryKey,
  getListDutiesQueryKey,
  getListAttendanceQueryKey,
  type AttendanceRecordDetail,
  type DutyAssignmentDetail,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  ChevronLeft, UserPlus, Trash2, ArrowLeftRight, Download,
  ClipboardList, Users, CalendarDays, MapPin, Clock, Footprints, AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrgBadge } from "@/components/org-badge";

const dutySchema = z.object({
  memberId: z.coerce.number().int().positive("Select a member"),
  designation: z.string().min(1, "Designation is required"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
});
type DutyFormValues = z.infer<typeof dutySchema>;

const swapSchema = z.object({ newMemberId: z.coerce.number().int().positive("Select a member") });
type SwapFormValues = z.infer<typeof swapSchema>;

export default function EventDetail() {
  const params = useParams();
  const id = params.id ? parseInt(params.id, 10) : 0;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: event, isLoading: eventLoading } = useGetEvent(id, { query: { enabled: !!id, queryKey: getGetEventQueryKey(id) } });
  const { data: duties, isLoading: dutiesLoading } = useListDuties(id, { query: { enabled: !!id, queryKey: getListDutiesQueryKey(id) } });
  const { data: attendanceRaw } = useListAttendance(id, {}, { query: { enabled: !!id, queryKey: getListAttendanceQueryKey(id, {}) } });
  const attendance = Array.isArray(attendanceRaw) ? (attendanceRaw as AttendanceRecordDetail[]) : [];
  const { data: members } = useListMembers();

  const createDuty = useCreateDuty();
  const deleteDuty = useDeleteDuty();
  const swapDuty = useSwapDuty();

  const [addOpen, setAddOpen] = useState(false);
  const [swapTarget, setSwapTarget] = useState<{ dutyId: number; memberName: string } | null>(null);

  const dutyForm = useForm<DutyFormValues>({
    resolver: zodResolver(dutySchema),
    defaultValues: { memberId: 0, designation: "", startTime: "", endTime: "" },
  });

  const swapForm = useForm<SwapFormValues>({
    resolver: zodResolver(swapSchema),
    defaultValues: { newMemberId: 0 },
  });

  const onAddDuty = (data: DutyFormValues) => {
    createDuty.mutate(
      { id, data: { memberId: data.memberId, designation: data.designation, startTime: data.startTime, endTime: data.endTime } },
      {
        onSuccess: () => {
          toast({ title: "Duty assignment added" });
          queryClient.invalidateQueries({ queryKey: getListDutiesQueryKey(id) });
          dutyForm.reset();
          setAddOpen(false);
        },
        onError: (err: any) => toast({ title: "Failed", description: err?.response?.data?.error ?? "Error", variant: "destructive" }),
      }
    );
  };

  const onSwap = (data: SwapFormValues) => {
    if (!swapTarget) return;
    swapDuty.mutate(
      { id, dutyId: swapTarget.dutyId, data: { newMemberId: data.newMemberId } },
      {
        onSuccess: () => {
          toast({ title: "Duty swapped" });
          queryClient.invalidateQueries({ queryKey: getListDutiesQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListAttendanceQueryKey(id, {}) });
          swapForm.reset();
          setSwapTarget(null);
        },
        onError: () => toast({ title: "Swap failed", variant: "destructive" }),
      }
    );
  };

  const handleDeleteDuty = (dutyId: number) => {
    deleteDuty.mutate(
      { id, dutyId },
      {
        onSuccess: () => {
          toast({ title: "Duty removed" });
          queryClient.invalidateQueries({ queryKey: getListDutiesQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListAttendanceQueryKey(id, {}) });
        },
        onError: () => toast({ title: "Failed to remove", variant: "destructive" }),
      }
    );
  };

  const exportCSV = () => {
    window.open(`/api/events/${id}/attendance?format=csv`, "_blank");
  };

  // Compute absent assigned members (duty assigned but no attendance scan)
  const scannedMemberIds = new Set(attendance.map(a => a.memberId));
  const absentDuties = (duties ?? []).filter(d => !scannedMemberIds.has(d.memberId));

  if (eventLoading) {
    return <div className="flex items-center justify-center py-20"><div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" /></div>;
  }

  if (!event) {
    return (
      <div className="text-center py-20 space-y-4">
        <h2 className="text-2xl font-bold">Event Not Found</h2>
        <Link href="/events"><Button>Back to Events</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link href="/events">
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0 mt-1">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{event.name}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
            <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{event.venue}</span>
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {format(new Date(event.eventDate + "T00:00:00"), "MMMM d, yyyy")}
            </span>
          </div>
        </div>
      </div>

      <Tabs defaultValue="duties">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="duties" className="flex-1 sm:flex-none">
            <Users className="h-4 w-4 mr-1.5" />Duty Roster ({duties?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="attendance" className="flex-1 sm:flex-none">
            <ClipboardList className="h-4 w-4 mr-1.5" />Attendance ({attendance.length})
          </TabsTrigger>
        </TabsList>

        {/* DUTY ROSTER TAB */}
        <TabsContent value="duties" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><UserPlus className="mr-2 h-4 w-4" />Assign Member</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Assign to Duty</DialogTitle></DialogHeader>
                <Form {...dutyForm}>
                  <form onSubmit={dutyForm.handleSubmit(onAddDuty)} className="space-y-4 pt-2">
                    <FormField control={dutyForm.control} name="memberId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Member</FormLabel>
                        <Select onValueChange={field.onChange} value={String(field.value || "")}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select a member" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {members?.map(m => (
                              <SelectItem key={m.id} value={String(m.id)}>
                                {m.name}{m.unit ? ` — ${m.unit}` : ""} ({m.organization})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={dutyForm.control} name="designation" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Designation / Station</FormLabel>
                        <FormControl><Input placeholder="PECC Gym" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField control={dutyForm.control} name="startTime" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time</FormLabel>
                          <FormControl><Input type="time" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={dutyForm.control} name="endTime" render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Time</FormLabel>
                          <FormControl><Input type="time" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <div className="flex gap-3 justify-end pt-2">
                      <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={createDuty.isPending}>
                        {createDuty.isPending ? "Assigning…" : "Assign"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {dutiesLoading ? (
            <div className="space-y-3">{[1, 2, 3].map(i => <Card key={i} className="h-20 animate-pulse" />)}</div>
          ) : duties && duties.length > 0 ? (
            <div className="space-y-2">
              {duties.map(duty => {
                const attended = scannedMemberIds.has(duty.memberId);
                return (
                  <Card key={duty.id} className={`p-4 ${attended ? "border-primary/30 bg-primary/5" : ""}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">{duty.memberName}</span>
                          {attended ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30">Present</span>
                          ) : (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-destructive/15 text-destructive border border-destructive/30">Not scanned</span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">{duty.memberOrganization}</div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-1">
                          <span className="font-medium text-foreground">{duty.designation}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{duty.startTime} – {duty.endTime}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={() => { setSwapTarget({ dutyId: duty.id, memberName: duty.memberName }); swapForm.reset(); }}
                        >
                          <ArrowLeftRight className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove duty assignment?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This removes {duty.memberName} from their duty slot at {duty.designation}.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteDuty(duty.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="p-10 text-center">
              <Users className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No duty assignments yet. Assign members to get started.</p>
            </Card>
          )}
        </TabsContent>

        {/* ATTENDANCE TAB */}
        <TabsContent value="attendance" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {attendance.length} attendance record{attendance.length !== 1 ? "s" : ""} logged
            </p>
            <Button variant="outline" size="sm" onClick={exportCSV} disabled={!attendance.length}>
              <Download className="mr-2 h-4 w-4" />Export CSV
            </Button>
          </div>

          {/* Absent assigned members */}
          {absentDuties.length > 0 && (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />Absent from duty ({absentDuties.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {absentDuties.map(d => (
                  <div key={d.id} className="flex items-center justify-between text-sm gap-2">
                    <div>
                      <span className="font-medium">{d.memberName}</span>
                      <span className="text-muted-foreground ml-2 text-xs">{d.designation} · {d.startTime}–{d.endTime}</span>
                    </div>
                    <OrgBadge organization={d.memberOrganization ?? "UERSC"} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {attendance.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-4 py-3 font-medium">Member</th>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Designation</th>
                      <th className="px-4 py-3 font-medium">Scanned At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {attendance.map(rec => (
                      <tr key={rec.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <div className="font-medium">{rec.memberName}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <OrgBadge organization={rec.memberOrganization ?? "UERSC"} />
                            {rec.memberUnit && <span className="text-[10px] text-muted-foreground">{rec.memberUnit}</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {rec.isWalkIn ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Footprints className="h-3 w-3" />Walk-in
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-primary">
                              <ClipboardList className="h-3 w-3" />Assigned
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {rec.designation ?? <span className="italic text-muted-foreground/50">—</span>}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {format(new Date(rec.scannedAt), "MMM d, h:mm a")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <Card className="p-10 text-center">
              <ClipboardList className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No attendance recorded yet. Use the scanner during an event to log entries.</p>
              <Link href="/scan">
                <Button className="mt-4" size="sm">Go to Scanner</Button>
              </Link>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Swap dialog */}
      <Dialog open={!!swapTarget} onOpenChange={open => { if (!open) setSwapTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Swap Duty — {swapTarget?.memberName}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Select the member who will take over this duty slot.</p>
          <Form {...swapForm}>
            <form onSubmit={swapForm.handleSubmit(onSwap)} className="space-y-4 pt-1">
              <FormField control={swapForm.control} name="newMemberId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Replace with</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "")}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select replacement member" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {members?.filter(m => m.name !== swapTarget?.memberName).map(m => (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.name}{m.unit ? ` — ${m.unit}` : ""} ({m.organization})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setSwapTarget(null)}>Cancel</Button>
                <Button type="submit" disabled={swapDuty.isPending}>
                  {swapDuty.isPending ? "Swapping…" : "Confirm Swap"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
