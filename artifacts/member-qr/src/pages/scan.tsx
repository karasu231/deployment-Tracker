import { useEffect, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { useScanMember, getScanMemberQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScanLine, CheckCircle2, XCircle, RefreshCw, User, ShieldAlert, Building2, Star } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

const orgColors: Record<string, string> = {
  UERSC: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  DRRRC: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  BOTH: "bg-purple-500/20 text-purple-300 border-purple-500/40",
};

const roleColors: Record<string, string> = {
  Commander: "bg-red-500/20 text-red-300 border-red-500/40",
  "Operations Chief": "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
  "Logistics Officer": "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  Secretary: "bg-green-500/20 text-green-300 border-green-500/40",
};

export default function Scan() {
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [scannerActive, setScannerActive] = useState(true);
  const [scannerInstance, setScannerInstance] = useState<Html5QrcodeScanner | null>(null);

  const { data: member, isError, isFetching } = useScanMember(scannedResult || "", {
    query: {
      enabled: !!scannedResult,
      retry: false,
      queryKey: getScanMemberQueryKey(scannedResult || ""),
    }
  });

  useEffect(() => {
    if (scannerActive && !scannerInstance) {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 220, height: 220 } },
        false
      );

      scanner.render(
        (decodedText) => {
          setScannedResult(decodedText);
          setScannerActive(false);
          scanner.clear().catch(() => {});
        },
        () => {}
      );

      setScannerInstance(scanner);
    }

    return () => {
      if (scannerInstance) {
        scannerInstance.clear().catch(() => {});
      }
    };
  }, [scannerActive, scannerInstance]);

  const resetScanner = () => {
    setScannedResult(null);
    setScannerInstance(null);
    setScannerActive(true);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 px-2">
      <div className="text-center space-y-1 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Access Scanner</h1>
        <p className="text-muted-foreground text-sm">Scan member QR codes to verify entry authorization.</p>
      </div>

      {!scannedResult && (
        <Card className="overflow-hidden border-2 border-primary/20">
          <CardContent className="p-0">
            <div id="qr-reader" className="w-full bg-black min-h-[280px]"></div>
            <div className="p-5 bg-card flex flex-col items-center justify-center text-center gap-3">
              <ScanLine className="h-9 w-9 text-primary animate-pulse" />
              <div>
                <h3 className="font-semibold">Waiting for scan...</h3>
                <p className="text-sm text-muted-foreground">Position the QR code within the frame</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {scannedResult && isFetching && (
        <Card className="border-2 border-muted animate-pulse">
          <CardContent className="p-12 flex flex-col items-center justify-center gap-4">
            <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            <h3 className="font-semibold text-lg">Verifying credentials...</h3>
          </CardContent>
        </Card>
      )}

      {scannedResult && !isFetching && member && (
        <Card className="border-2 border-primary overflow-hidden animate-in zoom-in-95 duration-300" data-testid="scan-result-granted">
          <div className="bg-primary p-5 sm:p-6 text-primary-foreground text-center">
            <div className="mx-auto w-14 h-14 bg-primary-foreground/20 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 size={28} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">ACCESS GRANTED</h2>
            <Badge variant="secondary" className="text-base px-3 py-0.5 uppercase font-bold tracking-wider">
              {member.membershipType} TIER
            </Badge>
          </div>
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-4 pb-5 border-b border-border">
              <div className="h-14 w-14 bg-muted rounded-full flex items-center justify-center shrink-0">
                <User size={28} className="text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-bold">{member.name}</h3>
                <p className="text-muted-foreground text-sm">ID: {member.id}</p>
              </div>
            </div>

            {/* Organization + Role badges */}
            <div className="flex flex-wrap gap-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${orgColors[member.organization] || orgColors["UERSC"]}`}>
                <Building2 size={11} />
                {member.organization}
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${roleColors[member.memberRole] || ""}`}>
                <Star size={11} />
                {member.memberRole}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/40 rounded-lg p-3">
                <div className="text-xs font-medium text-muted-foreground mb-1">Email</div>
                <div className="text-sm font-medium break-all">{member.email}</div>
              </div>
              <div className="bg-muted/40 rounded-lg p-3">
                <div className="text-xs font-medium text-muted-foreground mb-1">Registered</div>
                <div className="text-sm font-medium">{format(new Date(member.createdAt), 'MMM d, yyyy')}</div>
              </div>
              {member.phone && (
                <div className="col-span-2 bg-muted/40 rounded-lg p-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1">Phone</div>
                  <div className="text-sm font-medium">{member.phone}</div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button size="lg" className="flex-1" onClick={resetScanner} data-testid="button-scan-next">
                <RefreshCw className="mr-2 h-5 w-5" />
                Scan Next
              </Button>
              <Link href={`/members/${member.id}`} className="flex-1">
                <Button variant="outline" size="lg" className="w-full">
                  View Profile
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {scannedResult && !isFetching && isError && (
        <Card className="border-2 border-destructive overflow-hidden animate-in zoom-in-95 duration-300" data-testid="scan-result-denied">
          <div className="bg-destructive p-5 sm:p-6 text-destructive-foreground text-center">
            <div className="mx-auto w-14 h-14 bg-destructive-foreground/20 rounded-full flex items-center justify-center mb-3">
              <XCircle size={28} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">ACCESS DENIED</h2>
            <p className="text-destructive-foreground/90 font-medium text-sm">Invalid or expired credentials</p>
          </div>
          <CardContent className="p-6 sm:p-8 text-center">
            <ShieldAlert className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground mb-6 text-sm">
              The scanned QR code could not be found in the system. The membership may have been revoked or the code is invalid.
            </p>
            <Button size="lg" className="w-full" onClick={resetScanner}>
              <RefreshCw className="mr-2 h-5 w-5" />
              Scan Another Code
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
