export interface LaunchTarget {
  label: string;
  url: string;
}

export interface LaunchResult {
  opened: LaunchTarget[];
  blocked: LaunchTarget[];
}

/**
 * Launches one or more URLs synchronously inside a user gesture handler.
 * When opening multiple tabs, browsers may block tabs #2+ until pop-ups are allowed once.
 * Returns any blocked targets so the UI can show a friendly one-time prompt with direct links.
 */
export function launchTargets(
  targets: LaunchTarget[],
  openInNewTab: boolean,
): LaunchResult {
  if (targets.length === 0) {
    return { opened: [], blocked: [] };
  }

  if (targets.length === 1 && !openInNewTab) {
    window.location.assign(targets[0].url);
    return { opened: targets, blocked: [] };
  }

  const opened: LaunchTarget[] = [];
  const blocked: LaunchTarget[] = [];

  for (const target of targets) {
    const handle = window.open(target.url, "_blank", "noopener,noreferrer");
    if (handle === null) {
      blocked.push(target);
    } else {
      opened.push(target);
    }
  }

  return { opened, blocked };
}
