import type { SearchEngine } from "./types";

export interface FuzzyResult<T> {
  item: T;
  score: number;
  /** Matched character indices inside the target display string */
  indices: number[];
}

/**
 * Deterministic subsequence matcher tuned for launcher shortcuts.
 * Guarantees examples like:
 * - "yt" -> YouTube (#1)
 * - "yb" -> YouTube (#1 via ordered subsequence)
 * - "v"  -> YouTube Channel (#1 via exact shortcut)
 * - "cl" -> Claude (#1)
 */
function scoreSubsequence(
  query: string,
  target: string,
): { score: number; indices: number[] } | null {
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  if (!q) return { score: 0, indices: [] };
  if (q.length > t.length) return null;

  let qi = 0;
  let score = 0;
  let consecutive = 0;
  const indices: number[] = [];

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      indices.push(ti);
      qi++;
      consecutive++;

      // Exact start bonus
      if (ti === 0) score += 26;
      // Word boundary bonus (e.g., "c" in "YouTube Channel", "b" in "Brave Search")
      else if (t[ti - 1] === " " || t[ti - 1] === "-" || t[ti - 1] === ".") {
        score += 18;
      }
      // Consecutive match bonus
      score += 8 + consecutive * 6;
    } else {
      consecutive = 0;
      score -= 1;
    }
  }

  if (qi !== q.length) return null;

  // Prefer shorter tighter matches & exact prefix
  if (t === q) score += 120;
  else if (t.startsWith(q)) score += 60;
  score -= (t.length - q.length) * 0.45;

  return { score, indices };
}

export function matchEngines(
  engines: SearchEngine[],
  rawQuery: string,
  limit = 6,
  excludeIds?: Set<string>,
): FuzzyResult<SearchEngine>[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return engines
      .filter((e) => !excludeIds?.has(e.id))
      .sort(
        (a, b) =>
          (b.usageCount ?? 0) - (a.usageCount ?? 0) ||
          Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)),
      )
      .slice(0, limit)
      .map((item) => ({ item, score: 0, indices: [] }));
  }

  const results: FuzzyResult<SearchEngine>[] = [];

  for (const engine of engines) {
    if (excludeIds?.has(engine.id)) continue;

    let bestScore = -Infinity;
    let nameIndices: number[] = [];

    // 1. Shortcut exact/prefix/subsequence (highest priority!)
    const scLower = engine.shortcut.toLowerCase();
    if (scLower === query) {
      bestScore = 260;
    } else if (scLower.startsWith(query)) {
      bestScore = 175 - (scLower.length - query.length) * 5;
    } else {
      const scMatch = scoreSubsequence(query, scLower);
      if (scMatch) {
        bestScore = Math.max(bestScore, scMatch.score + 50);
      }
    }

    // 2. Engine Name match (captures "yb" -> "YouTube"!)
    const nameMatch = scoreSubsequence(query, engine.name);
    if (nameMatch) {
      nameIndices = nameMatch.indices;
      bestScore = Math.max(bestScore, nameMatch.score + 20);
    }

    // 3. Aliases match
    if (engine.aliases) {
      for (const alias of engine.aliases) {
        const aliasLower = alias.toLowerCase();
        if (aliasLower === query) {
          bestScore = Math.max(bestScore, 195);
        } else {
          const aliasMatch = scoreSubsequence(query, aliasLower);
          if (aliasMatch) {
            bestScore = Math.max(bestScore, aliasMatch.score + 10);
          }
        }
      }
    }

    // 4. Category light fallback (only for >= 3 chars to avoid noise)
    if (query.length >= 3) {
      const catMatch = scoreSubsequence(query, engine.category);
      if (catMatch && engine.category.toLowerCase().startsWith(query)) {
        bestScore = Math.max(bestScore, catMatch.score - 25);
      }
    }

    if (bestScore > -Infinity) {
      // Adaptive usage boost (gentle so shortcuts stay predictable)
      const usageBoost = Math.min(24, (engine.usageCount ?? 0) * 1.5);
      results.push({
        item: engine,
        score: bestScore + usageBoost,
        indices: nameIndices,
      });
    }
  }

  results.sort(
    (a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name),
  );
  return results.slice(0, limit);
}

export function matchText(query: string, text: string): number | null {
  const res = scoreSubsequence(query.trim(), text);
  return res ? res.score : null;
}
