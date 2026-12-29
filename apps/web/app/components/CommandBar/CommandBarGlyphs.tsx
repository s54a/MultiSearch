import {
  ArrowLeftRight,
  Binary,
  Bookmark,
  BookOpen,
  Calendar,
  Clock,
  CloudSun,
  Download,
  ExternalLink,
  Fingerprint,
  Globe,
  Grid2x2,
  Hash,
  Image as ImageIcon,
  Keyboard,
  KeyRound,
  Link2,
  Monitor,
  Moon,
  Palette,
  PanelBottom,
  Plus,
  Settings,
  Sparkles,
  StickyNote,
  Sun,
  Terminal,
  Trash2,
  Type,
  Upload,
} from "lucide-react";

import type { CommandIcon } from "@/lib/commands";
import type { UtilityResult } from "@/lib/utilities";

export function UtilityGlyph({ result }: { result: UtilityResult }) {
  if (result.kind === "color") {
    return (
      <span
        className="h-7 w-7 shrink-0 rounded-chip shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"
        style={{ backgroundColor: result.swatch }}
      />
    );
  }
  const cls = "h-4 w-4";
  const icon = (() => {
    switch (result.kind) {
      case "unit":
      case "currency":
        return <ArrowLeftRight className={cls} />;
      case "clock":
        return <Clock className={cls} />;
      case "weather":
        return <CloudSun className={cls} />;
      case "ip":
        return <Globe className={cls} />;
      case "dictionary":
        return <BookOpen className={cls} />;
      case "uuid":
        return <Fingerprint className={cls} />;
      case "password":
        return <KeyRound className={cls} />;
      case "timestamp":
        return <Clock className={cls} />;
      case "base64":
        return <Binary className={cls} />;
      case "url":
        return <Link2 className={cls} />;
      case "case":
        return <Type className={cls} />;
      case "stats":
        return <Hash className={cls} />;
      case "date":
        return <Calendar className={cls} />;
    }
  })();
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-chip bg-accent-soft text-accent">
      {icon}
    </span>
  );
}

export function CommandGlyph({
  icon,
  swatchColor,
}: {
  icon: CommandIcon;
  swatchColor?: string;
}) {
  if (swatchColor) {
    return (
      <span
        className="h-4 w-4 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,0.22)]"
        style={{ backgroundColor: swatchColor }}
      />
    );
  }
  const cls = "h-4 w-4";
  switch (icon) {
    case "settings":
      return <Settings className={cls} />;
    case "palette":
      return <Palette className={cls} />;
    case "moon":
      return <Moon className={cls} />;
    case "sun":
      return <Sun className={cls} />;
    case "terminal":
      return <Terminal className={cls} />;
    case "image":
      return <ImageIcon className={cls} />;
    case "keyboard":
      return <Keyboard className={cls} />;
    case "download":
      return <Download className={cls} />;
    case "upload":
      return <Upload className={cls} />;
    case "grid":
      return <Grid2x2 className={cls} />;
    case "plus":
      return <Plus className={cls} />;
    case "notes":
      return <StickyNote className={cls} />;
    case "bookmark":
      return <Bookmark className={cls} />;
    case "history":
      return <Clock className={cls} />;
    case "preset":
      return <Link2 className={cls} />;
    case "clock":
      return <Clock className={cls} />;
    case "dock":
      return <PanelBottom className={cls} />;
    case "external":
      return <ExternalLink className={cls} />;
    case "trash":
      return <Trash2 className={cls} />;
    case "sparkles":
      return <Sparkles className={cls} />;
    case "monitor":
      return <Monitor className={cls} />;
  }
}

export function HighlightedText({
  text,
  indices,
}: {
  text: string;
  indices: number[];
}) {
  if (!indices || indices.length === 0) return <>{text}</>;
  const hit = new Set(indices);
  return (
    <>
      {text.split("").map((ch, idx) =>
        hit.has(idx) ? (
          <mark key={idx} className="bg-transparent font-semibold text-accent">
            {ch}
          </mark>
        ) : (
          <span key={idx}>{ch}</span>
        ),
      )}
    </>
  );
}
