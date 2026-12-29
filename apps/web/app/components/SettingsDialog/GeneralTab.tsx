import type { QuoteSource } from "@/lib/quotes";
import type { WeatherClickTarget } from "@/lib/weather";

import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Switch } from "../ui/switch";
import { TabsContent } from "../ui/tabs";
import { Textarea } from "../ui/textarea";
import type { GeneralTabProps } from "./types";

export function GeneralTab({
  settings,
  searchableEngines,
  onUpdateSettings,
}: GeneralTabProps) {
  return (
    <TabsContent
      value="general"
      className="ms-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Default search engine</p>
          <p className="text-xs text-muted-foreground">
            Used when you press Enter without selecting a site chip.
          </p>
        </div>
        <Select
          value={settings.defaultEngineId}
          onValueChange={(value) =>
            onUpdateSettings({ defaultEngineId: value })
          }
        >
          <SelectTrigger aria-label="Default search engine" className="w-45">
            <SelectValue placeholder="Choose engine" />
          </SelectTrigger>
          <SelectContent>
            {searchableEngines.map((eng) => (
              <SelectItem key={eng.id} value={eng.id}>
                {eng.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Open in new tab by default</p>
          <p className="text-xs text-muted-foreground">
            Multi-engine searches always open in new tabs.
          </p>
        </div>
        <Switch
          checked={settings.openInNewTabByDefault}
          onCheckedChange={(checked) =>
            onUpdateSettings({ openInNewTabByDefault: checked })
          }
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Advanced short-token chaining</p>
          <p className="text-xs text-muted-foreground">
            After selecting an engine, tokens of 3 chars or less also suggest
            additional engines to chain.
          </p>
        </div>
        <Switch
          checked={settings.advancedShortTokenMode}
          onCheckedChange={(checked) =>
            onUpdateSettings({ advancedShortTokenMode: checked })
          }
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Multi-engine trigger char</p>
          <p className="text-xs text-muted-foreground">
            Type this inside the bar to pick another engine (default{" "}
            <code className="font-mono text-accent">!</code>).
          </p>
        </div>
        <Input
          value={settings.multiEngineTrigger}
          maxLength={2}
          onChange={(e) =>
            onUpdateSettings({
              multiEngineTrigger: e.target.value || "!",
            })
          }
          className="w-16 text-center font-mono"
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Show clock above search bar</p>
        </div>
        <Switch
          checked={settings.showClock}
          onCheckedChange={(checked) =>
            onUpdateSettings({ showClock: checked })
          }
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Show quote in normal mode</p>
          <p className="text-xs text-muted-foreground">
            Quiet quote below the dock (click to cycle).
          </p>
        </div>
        <Switch
          checked={settings.showQuote}
          onCheckedChange={(checked) =>
            onUpdateSettings({ showQuote: checked })
          }
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Show time in seconds</p>
          <p className="text-xs text-muted-foreground">
            Applies to both the top-bar clock and Zen mode clock.
          </p>
        </div>
        <Switch
          checked={settings.showSeconds}
          onCheckedChange={(checked) =>
            onUpdateSettings({ showSeconds: checked })
          }
        />
      </div>

      <div className="rounded-inner border border-border bg-muted/40 p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Zen Mode</p>
            <p className="text-xs text-muted-foreground">
              Hides MultiSearch text and the search bar until you type any key,{" "}
              <code className="font-mono text-accent">/</code>, or{" "}
              <code className="font-mono text-accent">Ctrl+K</code>.
            </p>
          </div>
          <Switch
            checked={settings.zenMode}
            onCheckedChange={(checked) =>
              onUpdateSettings({ zenMode: checked })
            }
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-muted-foreground">
              Show clock in Zen mode
            </span>
            <Switch
              checked={settings.zenShowClock}
              onCheckedChange={(checked) =>
                onUpdateSettings({ zenShowClock: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-muted-foreground">
              Show date in Zen mode
            </span>
            <Switch
              checked={settings.zenShowDate}
              onCheckedChange={(checked) =>
                onUpdateSettings({ zenShowDate: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-muted-foreground">
              Show greeting in Zen mode
            </span>
            <Switch
              checked={settings.zenShowGreeting}
              onCheckedChange={(checked) =>
                onUpdateSettings({ zenShowGreeting: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-muted-foreground">
              Show quote in Zen mode
            </span>
            <Switch
              checked={settings.zenShowQuote}
              onCheckedChange={(checked) =>
                onUpdateSettings({ zenShowQuote: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-muted-foreground">
              Quote source
            </span>
            <Select
              value={settings.quoteSource}
              onValueChange={(value) =>
                onUpdateSettings({ quoteSource: value as QuoteSource })
              }
            >
              <SelectTrigger
                aria-label="Quote source"
                className="h-8 w-47.5 text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mixed">Mixed (API + Curated)</SelectItem>
                <SelectItem value="naval">Only Naval Ravikant</SelectItem>
                <SelectItem value="custom">Custom quote list</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Textarea
            rows={3}
            value={settings.zenCustomQuote}
            onChange={(e) =>
              onUpdateSettings({ zenCustomQuote: e.target.value })
            }
            placeholder={
              settings.quoteSource === "custom"
                ? 'One quote per line, or JSON array: ["Quote 1", "Quote 2"]'
                : "Optional custom quotes (switch source to Custom list to cycle)..."
            }
            className="text-xs"
          />
          <p className="text-[10px] text-subtle">
            Live API quotes rotate on each page load and cache locally for 7
            days before expiring.
          </p>
        </div>
      </div>

      {/* Weather Widget */}
      <div className="rounded-inner border border-border bg-muted/40 p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Weather Widget</p>
            <p className="text-xs text-muted-foreground">
              Shows current temperature quietly beside the clock (city name or
              lat, lon).
            </p>
          </div>
          <Switch
            checked={settings.showWeatherWidget}
            onCheckedChange={(checked) =>
              onUpdateSettings({ showWeatherWidget: checked })
            }
          />
        </div>
        {settings.showWeatherWidget && (
          <div className="mt-3 flex flex-col gap-2.5 border-t border-border pt-3">
            <Input
              value={settings.weatherLocation}
              onChange={(e) =>
                onUpdateSettings({ weatherLocation: e.target.value })
              }
              placeholder="City name or coordinates (e.g. Bengaluru or 12.97, 77.59)"
              className="h-8 text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                On click, open
              </span>
              <Select
                value={settings.weatherClickTarget}
                onValueChange={(value) =>
                  onUpdateSettings({
                    weatherClickTarget: value as WeatherClickTarget,
                  })
                }
              >
                <SelectTrigger
                  aria-label="Weather click destination"
                  className="h-8 w-47.5 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="google">Google Weather</SelectItem>
                  <SelectItem value="accuweather">AccuWeather</SelectItem>
                  <SelectItem value="weather.com">Weather.com</SelectItem>
                  <SelectItem value="open-meteo">Open-Meteo</SelectItem>
                  <SelectItem value="custom">Custom URL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {settings.weatherClickTarget === "custom" && (
              <Input
                value={settings.weatherCustomUrl}
                onChange={(e) =>
                  onUpdateSettings({ weatherCustomUrl: e.target.value })
                }
                placeholder="https://wttr.in/%s or {location} template"
                className="h-8 font-mono text-xs"
              />
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Show pinned quick dock</p>
          <p className="text-xs text-muted-foreground">
            Compact row of favorite sites below the bar for mouse users.
          </p>
        </div>
        <Switch
          checked={settings.showPinnedDock}
          onCheckedChange={(checked) =>
            onUpdateSettings({ showPinnedDock: checked })
          }
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-sm font-medium">Cache favicons locally</p>
          <p className="text-xs text-muted-foreground">
            Stores fetched site icons in IndexedDB for instant offline load.
          </p>
        </div>
        <Switch
          checked={settings.cacheFaviconsLocally}
          onCheckedChange={(checked) =>
            onUpdateSettings({ cacheFaviconsLocally: checked })
          }
        />
      </div>
    </TabsContent>
  );
}
