import { siteConfig } from "../../config/site.ts";

export type LogLevel = "info" | "warn" | "error";

export function logEvent(level: LogLevel, event: string, context: Record<string, unknown> = {}) {
  if (!siteConfig.monitoring.structuredLogs) return;

  const entry = {
    ts: new Date().toISOString(),
    level,
    app: siteConfig.brand.slug,
    event,
    ...context,
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}
