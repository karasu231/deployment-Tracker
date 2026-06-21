import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

const orgStyle: Record<string, string> = {
  UERSC: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  DRRRC: "bg-orange-500/15 text-orange-400 border-orange-500/30",
};

interface OrgBadgeProps {
  organization: string;
  className?: string;
  size?: "xs" | "sm";
}

export function OrgBadge({ organization, className, size = "xs" }: OrgBadgeProps) {
  const iconSize = size === "xs" ? 10 : 11;
  const textClass = size === "xs" ? "text-[10px]" : "text-xs";

  if (organization === "BOTH") {
    return (
      <span className={cn("inline-flex items-center gap-1", className)}>
        <span className={cn(`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border ${orgStyle["UERSC"]}`, textClass)}>
          <Building2 size={iconSize} />UERSC
        </span>
        <span className={cn(`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border ${orgStyle["DRRRC"]}`, textClass)}>
          <Building2 size={iconSize} />DRRRC
        </span>
      </span>
    );
  }

  const style = orgStyle[organization] ?? orgStyle["UERSC"];
  return (
    <span className={cn(`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold border ${style}`, textClass, className)}>
      <Building2 size={iconSize} />{organization}
    </span>
  );
}
