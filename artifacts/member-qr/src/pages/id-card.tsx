import { useEffect, useRef, useState, useCallback } from "react";
import { useListMembers } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, Download, Upload, Image, QrCode, Move, RotateCcw } from "lucide-react";
import { Link } from "wouter";
import QRCode from "qrcode";

interface Rect { x: number; y: number; w: number; h: number }

const DEFAULT_PHOTO: Rect = { x: 20, y: 60, w: 100, h: 120 };
const DEFAULT_QR: Rect = { x: 20, y: 200, w: 90, h: 90 };

type DragTarget = "photo" | "qr" | null;

export default function IdCard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: members } = useListMembers();
  const { toast } = useToast();

  const [templateImg, setTemplateImg] = useState<HTMLImageElement | null>(null);
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrImg, setQrImg] = useState<HTMLImageElement | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [customName, setCustomName] = useState("");

  const [photoRect, setPhotoRect] = useState<Rect>({ ...DEFAULT_PHOTO });
  const [qrRect, setQrRect] = useState<Rect>({ ...DEFAULT_QR });

  const [photoSize, setPhotoSize] = useState(100);
  const [qrSize, setQrSize] = useState(90);

  const [canvasW, setCanvasW] = useState(400);
  const [canvasH, setCanvasH] = useState(250);

  // Drag state
  const dragging = useRef<DragTarget>(null);
  const dragOffset = useRef({ ox: 0, oy: 0 });
  const scale = useRef(1);

  // Keep rects in refs so draw callback is stable
  const photoRectRef = useRef(photoRect);
  const qrRectRef = useRef(qrRect);
  photoRectRef.current = photoRect;
  qrRectRef.current = qrRect;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (templateImg) {
      ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = "#1a1a2e";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 0, canvas.width, 40);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Upload your ID template above", canvas.width / 2, 26);
      ctx.fillStyle = "#475569";
      ctx.font = "11px sans-serif";
      ctx.fillText("Drag the photo and QR code boxes to position them", canvas.width / 2, canvas.height / 2);
    }

    const pr = photoRectRef.current;
    const qr = qrRectRef.current;

    // Photo slot
    if (photoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pr.x, pr.y, pr.w, pr.h);
      ctx.clip();
      ctx.drawImage(photoImg, pr.x, pr.y, pr.w, pr.h);
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(100,116,139,0.35)";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(pr.x, pr.y, pr.w, pr.h);
      ctx.setLineDash([]);
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Photo", pr.x + pr.w / 2, pr.y + pr.h / 2 + 4);
    }

    // QR slot
    if (qrImg) {
      ctx.drawImage(qrImg, qr.x, qr.y, qr.w, qr.h);
    } else {
      ctx.fillStyle = "rgba(100,116,139,0.35)";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(qr.x, qr.y, qr.w, qr.h);
      ctx.setLineDash([]);
      ctx.fillRect(qr.x, qr.y, qr.w, qr.h);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("QR", qr.x + qr.w / 2, qr.y + qr.h / 2 + 4);
    }
  }, [templateImg, photoImg, qrImg]);

  useEffect(() => { draw(); }, [draw, photoRect, qrRect]);

  // Compute canvas scale factor vs displayed size
  const getScale = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return 1;
    return canvas.width / canvas.offsetWidth;
  };

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const s = canvas.width / rect.width;
    return { x: (clientX - rect.left) * s, y: (clientY - rect.top) * s };
  };

  const hitTest = (x: number, y: number, r: Rect) =>
    x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    if (hitTest(x, y, photoRectRef.current)) {
      dragging.current = "photo";
      dragOffset.current = { ox: x - photoRectRef.current.x, oy: y - photoRectRef.current.y };
    } else if (hitTest(x, y, qrRectRef.current)) {
      dragging.current = "qr";
      dragOffset.current = { ox: x - qrRectRef.current.x, oy: y - qrRectRef.current.y };
    }
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    const nx = x - dragOffset.current.ox;
    const ny = y - dragOffset.current.oy;
    if (dragging.current === "photo") {
      setPhotoRect(r => ({ ...r, x: Math.max(0, Math.min(canvasW - r.w, nx)), y: Math.max(0, Math.min(canvasH - r.h, ny)) }));
    } else {
      setQrRect(r => ({ ...r, x: Math.max(0, Math.min(canvasW - r.w, nx)), y: Math.max(0, Math.min(canvasH - r.h, ny)) }));
    }
  };

  const onPointerUp = () => { dragging.current = null; };

  // Load template
  const loadTemplate = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      setCanvasW(img.naturalWidth);
      setCanvasH(img.naturalHeight);
      setTemplateImg(img);
    };
    img.src = url;
  };

  // Load member photo
  const loadPhoto = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => setPhotoImg(img);
    img.src = url;
  };

  // Generate QR from selected member
  const applyMember = async (memberId: string) => {
    const member = members?.find(m => String(m.id) === memberId);
    if (!member) return;
    setCustomName(member.name);
    try {
      const url = await QRCode.toDataURL(member.qrCode, {
        width: 300, margin: 1,
        color: { dark: "#000000", light: "#ffffff" },
      });
      setQrDataUrl(url);
      const img = new window.Image();
      img.onload = () => setQrImg(img);
      img.src = url;
    } catch {
      toast({ title: "Failed to generate QR", variant: "destructive" });
    }
  };

  // Update photo size
  useEffect(() => {
    setPhotoRect(r => ({ ...r, w: photoSize, h: Math.round(photoSize * 1.2) }));
  }, [photoSize]);

  useEffect(() => {
    setQrRect(r => ({ ...r, w: qrSize, h: qrSize }));
  }, [qrSize]);

  // Export
  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    const name = customName ? customName.replace(/\s+/g, "_") : "id-card";
    link.download = `${name}_ID.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast({ title: "ID card exported!" });
  };

  const reset = () => {
    setPhotoRect({ ...DEFAULT_PHOTO });
    setQrRect({ ...DEFAULT_QR });
    setPhotoSize(100);
    setQrSize(90);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/members">
          <Button variant="outline" size="icon" className="h-8 w-8 shrink-0">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">ID Card Generator</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Upload your template, select a member, drag to position, then export as PNG.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Controls */}
        <div className="space-y-4 lg:col-span-1">
          <Tabs defaultValue="setup">
            <TabsList className="w-full">
              <TabsTrigger value="setup" className="flex-1">Setup</TabsTrigger>
              <TabsTrigger value="position" className="flex-1">Position</TabsTrigger>
            </TabsList>

            <TabsContent value="setup" className="space-y-4 mt-3">
              {/* Template upload */}
              <Card>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Image className="h-4 w-4 text-muted-foreground" />ID Template
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <label className="flex flex-col items-center gap-2 border-2 border-dashed border-border rounded-lg p-4 cursor-pointer hover:border-primary/50 transition-colors text-center">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {templateImg ? "Template loaded ✓" : "Click to upload template image"}
                    </span>
                    <input type="file" accept="image/*" className="hidden"
                      onChange={e => { const f = e.target.files?.[0]; if (f) loadTemplate(f); }} />
                  </label>
                </CardContent>
              </Card>

              {/* Member select */}
              <Card>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm">Select Member</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  <Select value={selectedMemberId} onValueChange={v => { setSelectedMemberId(v); applyMember(v); }}>
                    <SelectTrigger><SelectValue placeholder="Choose a member…" /></SelectTrigger>
                    <SelectContent>
                      {members?.map(m => (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.name} — {m.organization}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div>
                    <Label className="text-xs text-muted-foreground">Display name (optional override)</Label>
                    <Input value={customName} onChange={e => setCustomName(e.target.value)}
                      placeholder="Name on card" className="mt-1" />
                  </div>
                </CardContent>
              </Card>

              {/* Member photo */}
              <Card>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Image className="h-4 w-4 text-muted-foreground" />Member Photo
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <label className="flex flex-col items-center gap-2 border-2 border-dashed border-border rounded-lg p-4 cursor-pointer hover:border-primary/50 transition-colors text-center">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {photoImg ? "Photo loaded ✓" : "Click to upload member photo"}
                    </span>
                    <input type="file" accept="image/*" className="hidden"
                      onChange={e => { const f = e.target.files?.[0]; if (f) loadPhoto(f); }} />
                  </label>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="position" className="space-y-4 mt-3">
              <Card>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Move className="h-4 w-4 text-muted-foreground" />Photo Box
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Width: {photoSize}px</Label>
                    <Slider value={[photoSize]} onValueChange={([v]) => setPhotoSize(v!)}
                      min={40} max={Math.round(canvasW * 0.6)} step={2} className="mt-1" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs text-muted-foreground">X</Label>
                      <Input type="number" value={Math.round(photoRect.x)}
                        onChange={e => setPhotoRect(r => ({ ...r, x: Number(e.target.value) }))}
                        className="mt-1 h-8 text-sm" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Y</Label>
                      <Input type="number" value={Math.round(photoRect.y)}
                        onChange={e => setPhotoRect(r => ({ ...r, y: Number(e.target.value) }))}
                        className="mt-1 h-8 text-sm" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-muted-foreground" />QR Code Box
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Size: {qrSize}px</Label>
                    <Slider value={[qrSize]} onValueChange={([v]) => setQrSize(v!)}
                      min={40} max={Math.round(canvasW * 0.5)} step={2} className="mt-1" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs text-muted-foreground">X</Label>
                      <Input type="number" value={Math.round(qrRect.x)}
                        onChange={e => setQrRect(r => ({ ...r, x: Number(e.target.value) }))}
                        className="mt-1 h-8 text-sm" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Y</Label>
                      <Input type="number" value={Math.round(qrRect.y)}
                        onChange={e => setQrRect(r => ({ ...r, y: Number(e.target.value) }))}
                        className="mt-1 h-8 text-sm" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button variant="outline" size="sm" className="w-full" onClick={reset}>
                <RotateCcw className="mr-2 h-4 w-4" />Reset Positions
              </Button>
            </TabsContent>
          </Tabs>

          <Button size="lg" className="w-full" onClick={exportPng}>
            <Download className="mr-2 h-5 w-5" />Export as PNG
          </Button>
        </div>

        {/* Canvas preview */}
        <div className="lg:col-span-2 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Preview</p>
            <p className="text-xs text-muted-foreground">
              {canvasW}×{canvasH}px — drag the dashed boxes to reposition
            </p>
          </div>
          <div ref={containerRef}
            className="border border-border rounded-xl overflow-hidden bg-muted/30 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
              className="w-full h-auto cursor-crosshair touch-none select-none"
              style={{ maxHeight: "70vh", objectFit: "contain" }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            />
          </div>
          <p className="text-xs text-muted-foreground text-center">
            Tip: Use the <strong>Position</strong> tab or drag directly on the preview to place photo and QR code precisely.
          </p>
        </div>
      </div>
    </div>
  );
}
