import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Users, UserPlus, QrCode, LayoutDashboard, Shield,
  Menu, X, LogOut, ChevronRight, CalendarDays, Upload, CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const roleColors: Record<string, string> = {
  Commander: "text-red-400",
  "Operations Chief": "text-yellow-400",
  "Logistics Officer": "text-cyan-400",
  Secretary: "text-green-400",
};

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/members", label: "Members Directory", icon: Users },
    { href: "/members/new", label: "Register Member", icon: UserPlus },
    { href: "/members/import", label: "Import Members", icon: Upload },
    { href: "/events", label: "Events & Duty Roster", icon: CalendarDays },
    { href: "/scan", label: "Scan QR", icon: QrCode },
    { href: "/id-card", label: "ID Card Generator", icon: CreditCard },
  ];

  const isActive = (href: string) =>
    href === "/"
      ? location === "/"
      : location === href || location.startsWith(href + "/");

  const handleLogout = async () => {
    await logout();
    toast({ title: "Signed out" });
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      {/* Top header */}
      <header className="h-14 border-b border-border bg-card flex items-center px-4 gap-3 sticky top-0 z-40">
        <button
          onClick={() => setOpen(v => !v)}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div className="flex items-center gap-2 flex-1">
          <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center shadow-sm shadow-primary/40">
            <Shield size={14} className="text-primary-foreground" />
          </div>
          <span className="font-bold tracking-tight text-sm sm:text-base">Deployment Tracker</span>
        </div>

        {user && (
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <div className={cn("text-xs font-semibold", roleColors[user.role] ?? "text-primary")}>{user.role}</div>
              <div className="text-[10px] text-muted-foreground">{user.name}</div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </header>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
      )}

      {/* Slide-in drawer */}
      <div className={cn(
        "fixed top-14 left-0 h-[calc(100vh-3.5rem)] w-64 bg-card border-r border-border z-40 flex flex-col transition-transform duration-200 ease-in-out",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        {user && (
          <div className="px-4 py-4 border-b border-border">
            <div className={cn("text-xs font-bold uppercase tracking-wider mb-0.5", roleColors[user.role] ?? "text-primary")}>
              {user.role}
            </div>
            <div className="text-sm text-muted-foreground">{user.name}</div>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon size={17} />
                <span className="flex-1">{item.label}</span>
                {active && <ChevronRight size={14} className="opacity-60" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={handleLogout}
          >
            <LogOut size={16} className="mr-2" />Sign Out
          </Button>
        </div>

        <div className="px-4 pb-4 pt-1">
          <p className="text-[10px] text-muted-foreground">UERSC / DRRRC &bull; Deployment Tracker</p>
        </div>
      </div>

      <main className="flex-1 p-4 sm:p-6 max-w-5xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
