/**
 * Safe recursive-descent math evaluator (zero eval / Function()).
 * Supports: + - * / % ^ ( ) sqrt abs round floor ceil sin cos tan log ln pi e
 * Plus human-friendly forms: "25% of 400", "1200 + 18%", "1,200 * 3"
 */

export interface CalcResult {
  expression: string;
  formatted: string;
  value: number;
}

const FUNCTIONS: Record<string, (n: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  log: Math.log10,
  ln: Math.log,
};

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

type Token =
  | { type: "num"; value: number }
  | { type: "op"; value: string }
  | { type: "fn"; value: string }
  | { type: "paren"; value: "(" | ")" };

function preprocess(raw: string): string {
  let expr = raw.trim().toLowerCase().replace(/,/g, "");
  // "25% of 400" -> "(25/100)*400"
  expr = expr.replace(
    /(\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)/g,
    "(($1/100)*$2)",
  );
  // "100 + 18%" -> "100*(1+18/100)"
  expr = expr.replace(
    /(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\s*%/g,
    "($1*(1+$2/100))",
  );
  // "100 - 18%" -> "100*(1-18/100)"
  expr = expr.replace(
    /(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*%/g,
    "($1*(1-$2/100))",
  );
  // Trailing standalone percent "50%" -> "(50/100)"
  expr = expr.replace(/(\d+(?:\.\d+)?)\s*%/g, "($1/100)");
  expr = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  return expr;
}

function tokenize(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === ".")) {
        if (expr[i] === ".") dotCount++;
        if (dotCount > 1) return null;
        numStr += expr[i++];
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ type: "num", value });
      continue;
    }
    if (/[a-z]/.test(ch)) {
      let ident = "";
      while (i < expr.length && /[a-z]/.test(expr[i])) {
        ident += expr[i++];
      }
      if (ident in CONSTANTS) {
        tokens.push({ type: "num", value: CONSTANTS[ident] });
      } else if (ident in FUNCTIONS) {
        tokens.push({ type: "fn", value: ident });
      } else {
        return null;
      }
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }
    if ("+-*/%^".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    return null;
  }

  return tokens;
}

export function evaluateCalc(raw: string): CalcResult | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return null;

  // Require at least one operator, paren, %, or function so bare numbers like "2026" don't trigger calc
  if (
    !/[+\-*/%^()]|\b(sqrt|abs|round|floor|ceil|sin|cos|tan|log|ln)\b/i.test(
      trimmed,
    )
  ) {
    return null;
  }

  const expr = preprocess(trimmed);
  const tokens = tokenize(expr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (
      peek()?.type === "op" &&
      (peek()?.value === "+" || peek()?.value === "-")
    ) {
      const op = consume()!.value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek()?.type === "op" &&
      (peek()?.value === "*" || peek()?.value === "/" || peek()?.value === "%")
    ) {
      const op = consume()!.value;
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") left /= right;
      else left %= right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === "op" && peek()?.value === "^") {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === "op" && peek()?.value === "-") {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === "op" && peek()?.value === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end");

    if (tok.type === "num") {
      consume();
      return tok.value;
    }
    if (tok.type === "fn") {
      consume();
      if (peek()?.type !== "paren" || peek()?.value !== "(") {
        throw new Error("Expected (");
      }
      consume();
      const arg = parseExpression();
      if (peek()?.type !== "paren" || peek()?.value !== ")") {
        throw new Error("Expected )");
      }
      consume();
      return FUNCTIONS[tok.value](arg);
    }
    if (tok.type === "paren" && tok.value === "(") {
      consume();
      const val = parseExpression();
      if (peek()?.type !== "paren" || peek()?.value !== ")") {
        throw new Error("Expected )");
      }
      consume();
      return val;
    }
    throw new Error("Invalid token");
  }

  try {
    const value = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(value)) return null;
    const rounded = Math.round(value * 1e10) / 1e10;
    const formatted =
      Math.abs(rounded) >= 1e12
        ? rounded.toExponential(4)
        : rounded.toLocaleString("en-US", { maximumFractionDigits: 8 });
    return { expression: trimmed, formatted, value: rounded };
  } catch {
    return null;
  }
}
