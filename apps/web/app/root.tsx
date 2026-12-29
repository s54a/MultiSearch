import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Route } from "./+types/root";
import "./app.css";

const THEME_INIT_SCRIPT = `
(() => {
  try {
    const raw = localStorage.getItem("multisearch:v2:settings");
    const parsed = raw ? JSON.parse(raw) : {};
    const theme = parsed.theme || "dark";
    document.documentElement.dataset.theme = theme;
    const rad = typeof parsed.borderRadius === "number" && Number.isFinite(parsed.borderRadius)
      ? Math.max(0, Math.min(20, Math.round(parsed.borderRadius)))
      : 12;
    const rs = document.documentElement.style;
    rs.setProperty("--radius-outer", rad + "px");
    rs.setProperty("--radius-inner", Math.round(rad * 0.68) + "px");
    rs.setProperty("--radius-chip", Math.round(rad * 0.45) + "px");
    rs.setProperty("--radius-kbd", Math.min(6, Math.round(rad * 0.3)) + "px");
    const defaults = { dark: "#38bdf8", light: "#0f766e", terminal: "#4ade80" };
    let accent = defaults[theme] || "#38bdf8";
    const hexByte = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    const ch = (c) => { const u = c / 255; return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4); };
    const getLum = (r, g, b) => 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
    const mixRgb = (r, g, b, tr, tg, tb, t) => "#" + hexByte(r + (tr - r) * t) + hexByte(g + (tg - g) * t) + hexByte(b + (tb - b) * t);
    if (parsed.accentColor && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor)) {
      accent = parsed.accentColor;
      const n = parseInt(accent.slice(1), 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      const rawLum = getLum(r, g, b);
      let uiHex = accent;
      if (theme === "light" && rawLum > 0.52) uiHex = mixRgb(r, g, b, 15, 23, 42, 0.58);
      else if (theme !== "light" && rawLum < 0.06) uiHex = mixRgb(r, g, b, 248, 250, 252, 0.55);
      const un = parseInt(uiHex.slice(1), 16);
      const ur = (un >> 16) & 255, ug = (un >> 8) & 255, ub = un & 255;
      const s = document.documentElement.style;
      s.setProperty("--accent", uiHex);
      s.setProperty("--accent-fg", getLum(ur, ug, ub) > 0.42 ? "#081018" : "#f8fafc");
      s.setProperty("--accent-soft", "rgba(" + ur + "," + ug + "," + ub + "," + (theme === "light" ? "0.14" : "0.16") + ")");
      s.setProperty("--surface-active", "rgba(" + ur + "," + ug + "," + ub + "," + (theme === "light" ? "0.18" : "0.14") + ")");
      s.setProperty("--ring", "rgba(" + ur + "," + ug + "," + ub + "," + (theme === "light" ? "0.58" : "0.52") + ")");
    }
    if (accent.toLowerCase() !== "#38bdf8" || rad !== 12) {
      const t = Math.min(1.15, rad / 18);
      const n = parseInt(accent.slice(1), 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      const light = mixRgb(r, g, b, 255, 255, 255, 0.32);
      const dark = mixRgb(r, g, b, 5, 11, 18, 0.28);
      const bright = getLum(r, g, b) > 0.36;
      const ink = bright ? "#07131e" : "#f8fafc";
      const lens = bright ? light : accent;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><defs><linearGradient id="fi-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="' + light + '"/><stop offset="48%" stop-color="' + accent + '"/><stop offset="100%" stop-color="' + dark + '"/></linearGradient><linearGradient id="fi-rim" x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fff" stop-opacity="0.46"/><stop offset="100%" stop-color="#fff" stop-opacity="0.06"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="' + (16 * t).toFixed(2) + '" fill="url(#fi-bg)"/><rect x="3" y="3" width="58" height="58" rx="' + (15 * t).toFixed(2) + '" stroke="url(#fi-rim)" stroke-width="1.5"/><rect x="27" y="12" width="24" height="24" rx="' + (7 * t).toFixed(2) + '" fill="' + ink + '" fill-opacity="0.22"/><rect x="20" y="18" width="25" height="25" rx="' + (7.5 * t).toFixed(2) + '" fill="' + ink + '" fill-opacity="0.38"/><rect x="12" y="24" width="28" height="28" rx="' + (8.5 * t).toFixed(2) + '" fill="' + ink + '"/><circle cx="24.5" cy="36.5" r="6" stroke="' + lens + '" stroke-width="3.4"/><path d="M29 41L33.5 45.5" stroke="' + lens + '" stroke-width="3.4" stroke-linecap="round"/></svg>';
      const olds = document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]');
      for (const el of olds) el.remove();
      const link = document.createElement("link");
      link.id = "ms-favicon-dynamic";
      link.rel = "icon";
      link.type = "image/svg+xml";
      link.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      document.head.appendChild(link);
    }
  } catch {
    document.documentElement.dataset.theme = "dark";
  }
})();
`;

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="MultiSearch — fast, keyboard-first command bar for searching one or many engines, custom templates, quick notes, bookmarks, and history."
        />
        <link
          id="ms-favicon-ico"
          rel="icon"
          type="image/x-icon"
          href="/favicon.ico"
          sizes="32x32"
        />
        <link
          id="ms-favicon-svg"
          rel="icon"
          type="image/svg+xml"
          href="/favicon.svg"
        />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body>
        <TooltipProvider delayDuration={260}>
          {children}
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                background: "var(--surface-solid)",
                color: "var(--fg)",
                border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius-inner)",
                fontFamily: "var(--font-active)",
              },
            }}
          />
        </TooltipProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Something went wrong";
  let detail = "An unexpected error occurred in MultiSearch.";

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`;
    detail = error.data || detail;
  } else if (error instanceof Error) {
    detail = error.message;
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="ms-surface ms-command-shell max-w-md p-6">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="ms-btn mt-4 rounded-chip bg-accent px-4 py-2 text-sm font-medium text-accent-foreground"
        >
          Reload page
        </button>
      </div>
    </main>
  );
}
