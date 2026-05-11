import { useEffect, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { useScanMember } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScanLine, CheckCircle2, XCircle, RefreshCw, User, ShieldAlert } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function Scan() {
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [scannerActive, setScannerActive] = useState(true);
  const [scannerInstance, setScannerInstance] = useState<Html5QrcodeScanner | null>(null);

  // We only enable the query when we have a scanned result
  const { data: member, isError, isFetching, error } = useScanMember(scannedResult || "", {
    query: {
      enabled: !!scannedResult,
      retry: false
    }
  });

  useEffect(() => {
    if (scannerActive && !scannerInstance) {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      );
      
      scanner.render(
        (decodedText) => {
          setScannedResult(decodedText);
          setScannerActive(false);
          scanner.clear().catch(console.error);
        },
        (errorMessage) => {
          // Ignore frequent scan errors when no QR is in frame
        }
      );
      
      setScannerInstance(scanner);
    }
    
    return () => {
      if (scannerInstance) {
        scannerInstance.clear().catch(console.error);
      }
    };
  }, [scannerActive, scannerInstance]);

  const resetScanner = () => {
    setScannedResult(null);
    setScannerInstance(null);
    setScannerActive(true);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2 mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Access Scanner</h1>
        <p className="text-muted-foreground">Scan member QR codes to verify entry authorization.</p>
      </div>

      {!scannedResult && (
        <Card className="overflow-hidden border-2 border-primary/20">
          <CardContent className="p-0">
            <div id="qr-reader" className="w-full bg-black min-h-[300px]"></div>
            <div className="p-6 bg-card flex flex-col items-center justify-center text-center gap-4">
              <ScanLine className="h-10 w-10 text-primary animate-pulse" />
              <div>
                <h3 className="font-semibold text-lg">Waiting for scan...</h3>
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
        <Card className="border-2 border-primary overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="bg-primary p-6 text-primary-foreground text-center">
            <div className="mx-auto w-16 h-16 bg-primary-foreground/20 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">ACCESS GRANTED</h2>
            <Badge variant="secondary" className="text-lg px-4 py-1 uppercase font-bold tracking-wider">
              {member.membershipType} TIER
            </Badge>
          </div>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border">
              <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center flex-shrink-0">
                <User size={32} className="text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-2xl font-bold">{member.name}</h3>
                <p className="text-muted-foreground">ID: {member.id}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div>
                <div className="text-sm font-medium text-muted-foreground">Email</div>
                <div>{member.email}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">Registered</div>
                <div>{format(new Date(member.createdAt), 'MMM d, yyyy')}</div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button size="lg" className="flex-1" onClick={resetScanner}>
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
        <Card className="border-2 border-destructive overflow-hidden animate-in shake duration-300">
          <div className="bg-destructive p-6 text-destructive-foreground text-center">
            <div className="mx-auto w-16 h-16 bg-destructive-foreground/20 rounded-full flex items-center justify-center mb-4">
              <XCircle size={32} />
            </div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">ACCESS DENIED</h2>
            <p className="text-destructive-foreground/90 font-medium">Invalid or expired credentials</p>
          </div>
          <CardContent className="p-8 text-center">
            <ShieldAlert className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-8">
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
