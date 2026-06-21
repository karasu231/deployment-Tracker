import { useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, ChevronLeft, Download } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListMembersQueryKey, getGetMemberStatsQueryKey } from "@workspace/api-client-react";

interface ImportResult {
  created: number;
  skipped: number;
  errors: string[];
  members: Array<{ id: number; name: string; email: string; qrCode: string }>;
}

export default function ImportMembers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setFileName(file.name);
    setPending(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/members/import", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      setResult(data as ImportResult);
      queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetMemberStatsQueryKey() });
      toast({ title: `Imported ${data.created} member${data.created !== 1 ? "s" : ""}` });
    } catch (err: any) {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    } finally {
      setPending(false);
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["csv", "xlsx", "xls"].includes(ext ?? "")) {
      toast({ title: "Unsupported file type", description: "Use CSV or Excel (.xlsx/.xls)", variant: "destructive" });
      return;
    }
    processFile(file);
  };

  const downloadTemplate = () => {
    const csv = "name,email,phone,organization,unit\nJuan Dela Cruz,juan@example.com,09123456789,UERSC,Search & Rescue\nMaria Santos,maria@example.com,,DRRRC,Medical\nPedro Garcia,pedro@example.com,,BOTH,Logistics";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "members-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/members">
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Import Members</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Upload a CSV or Excel file to bulk-register members with QR codes</p>
        </div>
      </div>

      {/* Template download */}
      <Card className="p-4 flex items-center justify-between gap-3 bg-muted/30">
        <div>
          <p className="text-sm font-medium">Need a template?</p>
          <p className="text-xs text-muted-foreground">
            Required: <code className="bg-muted px-1 rounded">name</code>, <code className="bg-muted px-1 rounded">email</code> — Optional: <code className="bg-muted px-1 rounded">phone</code>, <code className="bg-muted px-1 rounded">organization</code>, <code className="bg-muted px-1 rounded">unit</code>
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={downloadTemplate} className="shrink-0">
          <Download className="mr-2 h-4 w-4" />Template
        </Button>
      </Card>

      {/* Drop zone */}
      <Card
        className={`border-2 border-dashed transition-colors cursor-pointer ${dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
        onClick={() => fileRef.current?.click()}
      >
        <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
          {pending ? (
            <>
              <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              <p className="font-medium">Importing {fileName}…</p>
              <p className="text-sm text-muted-foreground">Generating QR codes for each member</p>
            </>
          ) : (
            <>
              <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center">
                <FileSpreadsheet className="h-7 w-7 text-muted-foreground" />
              </div>
              <div>
                <p className="font-semibold">Drop your file here or click to browse</p>
                <p className="text-sm text-muted-foreground mt-1">CSV, XLSX, or XLS — up to 10 MB</p>
              </div>
              <Button variant="secondary" size="sm" type="button">
                <Upload className="mr-2 h-4 w-4" />Choose File
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={e => handleFile(e.target.files?.[0])}
      />

      {/* Results */}
      {result && (
        <Card className="overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Import Complete — {fileName}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-primary/10 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-primary">{result.created}</div>
                <div className="text-xs text-muted-foreground mt-0.5">Created</div>
              </div>
              <div className="bg-muted/50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold">{result.skipped}</div>
                <div className="text-xs text-muted-foreground mt-0.5">Skipped (duplicate)</div>
              </div>
              <div className={`rounded-lg p-3 text-center ${result.errors.length > 0 ? "bg-destructive/10" : "bg-muted/50"}`}>
                <div className={`text-2xl font-bold ${result.errors.length > 0 ? "text-destructive" : ""}`}>{result.errors.length}</div>
                <div className="text-xs text-muted-foreground mt-0.5">Errors</div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="bg-destructive/10 rounded-lg p-3 space-y-1">
                <p className="text-sm font-medium text-destructive flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" />Row errors
                </p>
                {result.errors.map((e, i) => (
                  <p key={i} className="text-xs text-muted-foreground pl-5">{e}</p>
                ))}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setResult(null); setFileName(null); if (fileRef.current) fileRef.current.value = ""; }}
              >
                Import Another
              </Button>
              <Link href="/members" className="flex-1">
                <Button className="w-full">View Directory</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
