import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateMember, getListMembersQueryKey, getGetMemberStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { QRCodeDisplay } from "@/components/qr-code-display";
import { Link } from "wouter";
import { CheckCircle2, ChevronLeft, ArrowRight } from "lucide-react";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  membershipType: z.enum(["basic", "premium", "vip"]),
  memberRole: z.enum(["Commander", "Operations Chief", "Logistics Officer", "Secretary"]),
  organization: z.enum(["UERSC", "DRRRC", "BOTH"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function NewMember() {
  const [registeredMember, setRegisteredMember] = useState<{id: number, qrCode: string, name: string} | null>(null);
  const createMember = useCreateMember();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      membershipType: "basic",
      memberRole: "Secretary",
      organization: "UERSC",
      notes: "",
    },
  });

  const onSubmit = (data: FormValues) => {
    createMember.mutate(
      { data },
      {
        onSuccess: (member) => {
          toast({ title: "Registration Successful", description: `${member.name} has been registered.` });
          queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetMemberStatsQueryKey() });
          setRegisteredMember({ id: member.id, qrCode: member.qrCode, name: member.name });
        },
        onError: (err) => {
          toast({ title: "Registration Failed", description: (err as any).error?.error || "An error occurred", variant: "destructive" });
        }
      }
    );
  };

  if (registeredMember) {
    return (
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 px-2">
        <div className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-primary/20 text-primary rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Registration Complete</h1>
          <p className="text-muted-foreground">Access granted for {registeredMember.name}</p>
        </div>

        <Card className="overflow-hidden border-primary/20 shadow-lg shadow-primary/5">
          <div className="bg-primary/5 p-6 sm:p-8 flex flex-col items-center justify-center">
            <QRCodeDisplay value={registeredMember.qrCode} size={260} />
            <p className="mt-6 text-sm text-center text-muted-foreground max-w-md">
              Have the member save this QR code to their device. It will be required for entry scanning.
            </p>
          </div>
          <div className="p-4 sm:p-6 bg-card border-t border-border flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
            <Button variant="ghost" className="w-full sm:w-auto" onClick={() => { setRegisteredMember(null); form.reset(); }}>
              Register Another
            </Button>
            <Link href={`/members/${registeredMember.id}`} className="w-full sm:w-auto">
              <Button className="w-full">
                View Profile <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 px-2">
      <div className="flex items-center gap-4">
        <Link href="/members">
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">New Registration</h1>
          <p className="text-muted-foreground text-sm">Create a new membership record and generate access credentials.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Member Details</CardTitle>
          <CardDescription>Enter the member's information and assign their role and organization.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Juan Dela Cruz" data-testid="input-name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="juan@example.com" data-testid="input-email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="+63 912 345 6789" data-testid="input-phone" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="membershipType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Access Tier</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-membership-type">
                            <SelectValue placeholder="Select tier" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="basic">Basic</SelectItem>
                          <SelectItem value="premium">Premium</SelectItem>
                          <SelectItem value="vip">VIP</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  control={form.control}
                  name="memberRole"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role / Position</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-member-role">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Commander">Commander</SelectItem>
                          <SelectItem value="Operations Chief">Operations Chief</SelectItem>
                          <SelectItem value="Logistics Officer">Logistics Officer</SelectItem>
                          <SelectItem value="Secretary">Secretary</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="organization"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Organization</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-organization">
                            <SelectValue placeholder="Select organization" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="UERSC">UERSC</SelectItem>
                          <SelectItem value="DRRRC">DRRRC</SelectItem>
                          <SelectItem value="BOTH">BOTH</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Internal Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any special requirements or notes for staff..."
                        className="resize-none"
                        data-testid="input-notes"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
                <Link href="/members">
                  <Button variant="outline" type="button" className="w-full sm:w-auto">Cancel</Button>
                </Link>
                <Button type="submit" disabled={createMember.isPending} data-testid="button-submit" className="w-full sm:w-auto">
                  {createMember.isPending ? "Generating Credentials..." : "Complete Registration"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
