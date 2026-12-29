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
    const theme = raw ? (JSON.parse(raw).theme || "dark") : "dark";
    document.documentElement.dataset.theme = theme;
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
