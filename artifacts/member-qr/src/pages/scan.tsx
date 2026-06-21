import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { useListEvents } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ScanLine, CheckCircle2, XCircle, RefreshCw, User,
  Clock, CalendarDays, AlertCircle, Footprints,
} from "lucide-react";
import { format } from "date-fns";
import { OrgBadge } from "@/components/org-badge";

interface ScanResult {
  member: { id: number; name: string; email: string; phone?: string | null; organization: string; unit?: string | null; createdAt: string };
  accessGranted: boolean;
  alreadyLogged: boolean;
  isWalkIn: boolean;
  duty: { memberName: string; designation: string; startTime: string; endTime: string } | null;
  attendance: { scannedAt: string } | null;
  message: string;
}

export default function Scan() {
  const { data: events } = useListEvents();
  const [eventId, setEventId] = useState<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const startScanner = () => {
    if (scannerRef.current) return;
    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 220, height: 220 } },
      false
    );
    scanner.render(
      async (decodedText) => {
        if (!eventId) return;
        await scanner.clear().catch(() => {});
        scannerRef.current = null;
        setScanning(false);
        setLoading(true);
        setError(null);
        try {
          const res = await fetch("/api/attendance/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ qrCode: decodedText, eventId }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "Scan failed");
          setResult(data as ScanResult);
        } catch (err: any) {
          setError(err.message ?? "Unknown error");
        } finally {
          setLoading(false);
        }
      },
      () => {}
    );
    scannerRef.current = scanner;
    setScanning(true);
  };

  const reset = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(() => {});
      scannerRef.current = null;
    }
    setResult(null);
    setError(null);
    setScanning(false);
    setLoading(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) scannerRef.current.clear().catch(() => {});
    };
  }, []);

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="text-center space-y-1 mb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Access Scanner</h1>
        <p className="text-muted-foreground text-sm">Select an event and scan any member QR code to log attendance.</p>
      </div>

      {/* Event selector */}
      <Card className="p-4">
        <label className="text-sm font-medium mb-2 block">Select Event</label>
        <Select
          value={eventId ? String(eventId) : ""}
          onValueChange={val => { reset(); setEventId(Number(val)); }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choose an event to scan for…" />
          </SelectTrigger>
          <SelectContent>
            {events?.map(ev => (
              <SelectItem key={ev.id} value={String(ev.id)}>
                <span className="font-medium">{ev.name}</span>
                <span className="text-muted-foreground ml-2 text-xs">
                  {format(new Date(ev.eventDate + "T00:00:00"), "MMM d, yyyy")} — {ev.venue}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Card>

      {/* No event selected */}
      {!eventId && (
        <Card className="p-10 text-center">
          <CalendarDays className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Select an event above to start scanning QR codes.</p>
        </Card>
      )}

      {/* Scanner */}
      {eventId && !result && !loading && (
        <Card className="overflow-hidden border-2 border-primary/20">
          <CardContent className="p-0">
            <div id="qr-reader" className="w-full bg-black min-h-[280px]" />
            {!scanning && (
              <div className="p-5 flex flex-col items-center gap-3 text-center">
                <Button size="lg" className="w-full sm:w-auto" onClick={startScanner}>
                  <ScanLine className="mr-2 h-5 w-5" />Start Scanning
                </Button>
              </div>
            )}
            {scanning && (
              <div className="p-4 text-center">
                <ScanLine className="h-7 w-7 text-primary animate-pulse mx-auto mb-1" />
                <p className="text-sm text-muted-foreground">Position the QR code within the frame</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Loading */}
      {loading && (
        <Card className="p-12 flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="font-semibold">Verifying credentials…</p>
        </Card>
      )}

      {/* Error */}
      {error && (
        <Card className="border-2 border-destructive p-6 text-center space-y-3">
          <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
          <p className="font-semibold">{error}</p>
          <Button onClick={reset} className="w-full"><RefreshCw className="mr-2 h-4 w-4" />Try Again</Button>
        </Card>
      )}

      {/* ACCESS GRANTED */}
      {result && result.accessGranted && (
        <Card className={`border-2 overflow-hidden animate-in zoom-in-95 duration-300 ${result.alreadyLogged ? "border-yellow-500" : "border-primary"}`}>
          <div className={`p-5 text-primary-foreground text-center ${result.alreadyLogged ? "bg-yellow-500" : "bg-primary"}`}>
            <div className="mx-auto w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 size={28} />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-1">ACCESS GRANTED</h2>
            {result.alreadyLogged && <p className="text-sm opacity-90">Already logged in</p>}
            {result.isWalkIn && !result.alreadyLogged && (
              <p className="text-sm opacity-90 flex items-center justify-center gap-1.5">
                <Footprints size={14} />Walk-in
              </p>
            )}
          </div>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-4 pb-4 border-b border-border">
              <div className="h-14 w-14 bg-muted rounded-full flex items-center justify-center shrink-0">
                <User size={28} className="text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-xl font-bold">{result.member.name}</h3>
                <p className="text-muted-foreground text-sm">ID: {result.member.id}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <OrgBadge organization={result.member.organization} size="sm" />
              {result.member.unit && (
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{result.member.unit}</span>
              )}
            </div>

            {result.duty && (
              <div className="bg-muted/40 rounded-lg p-3 space-y-1">
                <div className="text-xs text-muted-foreground">Duty Assignment</div>
                <div className="font-medium">{result.duty.designation}</div>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock size={13} />{result.duty.startTime} – {result.duty.endTime}
                </div>
              </div>
            )}

            {result.isWalkIn && !result.duty && (
              <div className="bg-muted/40 rounded-lg p-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Footprints size={14} />Walk-in — no duty assignment for this event
              </div>
            )}

            {result.attendance && (
              <div className="text-xs text-muted-foreground">
                Logged at: {format(new Date(result.attendance.scannedAt), "h:mm a")}
              </div>
            )}

            <Button size="lg" className="w-full" onClick={reset}>
              <RefreshCw className="mr-2 h-5 w-5" />Scan Next
            </Button>
          </CardContent>
        </Card>
      )}

      {/* NOT FOUND / ERROR */}
      {result && !result.accessGranted && (
        <Card className="border-2 border-destructive overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="bg-destructive p-5 text-destructive-foreground text-center">
            <div className="mx-auto w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mb-3">
              <XCircle size={28} />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-1">ACCESS DENIED</h2>
          </div>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              <User size={20} className="text-muted-foreground shrink-0" />
              <div>
                <div className="font-semibold">{result.member.name}</div>
                <div className="text-xs text-muted-foreground">{result.member.email}</div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{result.message}</p>
            <Button size="lg" className="w-full" onClick={reset}>
              <RefreshCw className="mr-2 h-5 w-5" />Scan Another
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
