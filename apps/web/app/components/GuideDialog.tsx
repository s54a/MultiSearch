import { ArrowUpRight, BookOpen } from "lucide-react";

import { BrandMark } from "./BrandMark";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

interface GuideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accentColor?: string;
  borderRadius?: number;
  onTryExample: (example: string) => void;
}

interface GuideEntry {
  example: string;
  label: string;
  detail: string;
}

const SHORTCUT_ITEMS: { keys: string[]; desc: string }[] = [
  { keys: ["/", "Ctrl+K"], desc: "Focus the command bar (or wake Zen Mode)" },
  { keys: ["Tab", "Space"], desc: "Lock the highlighted search engine chip" },
  { keys: ["Enter"], desc: "Search in current tab (or run command/copy)" },
  { keys: ["Ctrl+Enter", "⇧Enter"], desc: "Open search in a new tab" },
  { keys: ["!"], desc: "Chain another engine mid-query (e.g. !fl)" },
  { keys: ["a,f"], desc: "Multi-engine shorthand (+ Space to lock both)" },
  { keys: ["@"], desc: "Open All Search Engines browser" },
  { keys: ["Alt+E"], desc: "Toggle multi-engine picker" },
  { keys: ["Alt+T"], desc: "Cycle Dark / Light / Terminal theme" },
  { keys: ["Alt+,"], desc: "Open Settings" },
  { keys: ["Alt+N"], desc: "Open Notes, Bookmarks, History & Presets" },
  { keys: ["Esc"], desc: "Close dropdown / return to Zen Mode" },
];

const COMMAND_EXAMPLES: GuideEntry[] = [
  {
    example: "settings",
    label: "Settings",
    detail: "Open settings, appearance, shortcuts, or backup",
  },
  {
    example: "zen",
    label: "Zen Mode",
    detail: "Hide UI until you type any key, / or Ctrl+K",
  },
  {
    example: "theme light",
    label: "Switch Theme",
    detail: "dark, light, or terminal live from the bar",
  },
  {
    example: "radius 6",
    label: "Border Radius",
    detail: "Custom corner radius (0–20px) + logo & favicon",
  },
  {
    example: "accent coral",
    label: "Accent Color",
    detail: "Switch swatches live (Sky, Mint, Coral, Amber...)",
  },
  {
    example: "naval",
    label: "Naval Quotes",
    detail: "Toggle Only Naval Ravikant quotes in Zen Mode",
  },
  {
    example: "seconds",
    label: "Clock Seconds",
    detail: "Show live seconds in top bar & Zen clock",
  },
  {
    example: "unsplash",
    label: "Unsplash Photo",
    detail: "Load a fresh photo for your active category",
  },
  {
    example: "wallpaper pine",
    label: "Wallpaper Preset",
    detail: "Switch colors, gradients, or custom wallpapers",
  },
];

const UTILITY_EXAMPLES: GuideEntry[] = [
  {
    example: "25% of 400",
    label: "Calculator",
    detail: "Math, %, ^, sqrt(), sin(), log()",
  },
  {
    example: "10 km to mi",
    label: "Unit Converter",
    detail: "Length, weight, temp, data, speed, time",
  },
  {
    example: "100 usd to inr",
    label: "Currency",
    detail: "Live Frankfurter rates (6h cache), symbols ok ($25)",
  },
  {
    example: "ip",
    label: "Public IP",
    detail: "Shows IPv4/IPv6, city, country & ISP",
  },
  {
    example: "time tokyo",
    label: "World Clock",
    detail: "Also converts: 5pm est to ist",
  },
  {
    example: "#38bdf8",
    label: "Color Converter",
    detail: "HEX, RGB, HSL with live swatch & copy pills",
  },
  {
    example: "uuid",
    label: "UUID Generator",
    detail: "Generates a fresh v4 UUID",
  },
  {
    example: "password 20",
    label: "Password",
    detail: "Crypto-random password (8–64 chars)",
  },
  {
    example: "unix",
    label: "Unix Timestamp",
    detail: "Current epoch or convert 10/13-digit epoch",
  },
  {
    example: "b64 hello world",
    label: "Base64 / URL",
    detail: "b64, b64d, urlencode, urldecode",
  },
  {
    example: "title hello world",
    label: "Text Case & Stats",
    detail: "upper, lower, title, slug, camel, snake, words",
  },
  {
    example: "date until 29-12-2027",
    label: "Date Math",
    detail: "YYYY-MM-DD, DD-MM-YYYY, date + 30 days, today",
  },
  {
    example: "meaning serendipity",
    label: "Dictionary",
    detail: "Full definition, part of speech & phonetic",
  },
];

const PREFIX_EXAMPLES: GuideEntry[] = [
  {
    example: "n buy milk",
    label: "Quick Note",
    detail: "Press Enter to save locally in your browser",
  },
  {
    example: "b github.com",
    label: "Bookmarks",
    detail: "Search saved bookmarks or save a URL",
  },
  {
    example: "h ",
    label: "Search History",
    detail: "Filter & re-run past searches",
  },
  {
    example: "v beebomco",
    label: "YouTube Channel",
    detail: "Type v + Space, then channel handle",
  },
  {
    example: "tr",
    label: "Google Translate",
    detail: "Pick tr + Space → type language → type text → Enter",
  },
];

export function GuideDialog({
  open,
  onOpenChange,
  accentColor,
  borderRadius,
  onTryExample,
}: GuideDialogProps) {
  const tryCmd = (example: string) => {
    onOpenChange(false);
    onTryExample(example);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(86vh,720px)] w-[min(95vw,780px)]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <BrandMark
              accent={accentColor}
              borderRadius={borderRadius}
              size={26}
            />
            <div>
              <DialogTitle className="flex items-center gap-2">
                Guide &amp; Glossary
                <BookOpen className="h-4 w-4 text-accent" />
              </DialogTitle>
              <DialogDescription>
                Everything MultiSearch can do. Click any example chip to try it
                straight inside the command bar.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="ms-scroll flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
          {/* Shortcuts */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Keyboard Shortcuts
            </h3>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {SHORTCUT_ITEMS.map((item) => (
                <div
                  key={item.desc}
                  className="flex items-center justify-between gap-3 rounded-inner bg-muted px-3 py-2 shadow-[0_0_0_1px_var(--border)]"
                >
                  <span className="text-xs text-foreground">{item.desc}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {item.keys.map((k) => (
                      <kbd key={k} className="ms-kbd">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Inline Prefixes */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Quick Prefixes
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {PREFIX_EXAMPLES.map((entry) => (
                <button
                  key={entry.label}
                  type="button"
                  onClick={() => tryCmd(entry.example)}
                  className="ms-btn group flex items-center justify-between gap-2 rounded-inner bg-muted px-3 py-2.5 text-left shadow-[0_0_0_1px_var(--border)] hover:bg-surface-hover"
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      {entry.label}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {entry.detail}
                    </span>
                    <code className="mt-1 inline-block rounded-chip bg-surface-solid px-1.5 py-0.5 font-mono text-[10px] text-accent">
                      {entry.example.trim() || "h "}
                    </code>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-subtle transition-colors group-hover:text-accent" />
                </button>
              ))}
            </div>
          </section>

          {/* Built-in Commands */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Built-in Commands
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {COMMAND_EXAMPLES.map((entry) => (
                <button
                  key={entry.label}
                  type="button"
                  onClick={() => tryCmd(entry.example)}
                  className="ms-btn group flex items-center justify-between gap-2 rounded-inner bg-muted px-3 py-2.5 text-left shadow-[0_0_0_1px_var(--border)] hover:bg-surface-hover"
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      {entry.label}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {entry.detail}
                    </span>
                    <code className="mt-1 inline-block rounded-chip bg-surface-solid px-1.5 py-0.5 font-mono text-[10px] text-accent">
                      {entry.example}
                    </code>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-subtle transition-colors group-hover:text-accent" />
                </button>
              ))}
            </div>
          </section>

          {/* Inline Utilities */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Inline Utilities
            </h3>
            <p className="mb-2.5 text-[11px] text-subtle">
              Weather is a configurable widget (Settings → General). Enter your
              city name or lat, lon coordinates.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {UTILITY_EXAMPLES.map((entry) => (
                <button
                  key={entry.label}
                  type="button"
                  onClick={() => tryCmd(entry.example)}
                  className="ms-btn group flex items-center justify-between gap-2 rounded-inner bg-muted px-3 py-2.5 text-left shadow-[0_0_0_1px_var(--border)] hover:bg-surface-hover"
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      {entry.label}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {entry.detail}
                    </span>
                    <code className="mt-1 inline-block rounded-chip bg-surface-solid px-1.5 py-0.5 font-mono text-[10px] text-accent">
                      {entry.example}
                    </code>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-subtle transition-colors group-hover:text-accent" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
