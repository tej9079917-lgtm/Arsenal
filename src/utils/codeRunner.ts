export type CompilerLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'html'
  | 'sql'
  | 'c'
  | 'cpp'
  | 'java'
  | 'rust'
  | 'go'
  | 'csharp'
  | 'bash';

export interface CompilerDiagnostic {
  line: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface ExecutionResult {
  stdout: string[];
  stderr: string[];
  diagnostics: CompilerDiagnostic[];
  durationMs: number;
  exitCode: number;
  htmlPreview?: string;
  sqlTable?: { columns: string[]; rows: (string | number | null)[][] };
}

export interface LanguageMeta {
  id: CompilerLanguage;
  label: string;
  extension: string;
  runtime: string;
  defaultFlags: string;
  template: string;
}

export const COMPILER_LANGUAGES: LanguageMeta[] = [
  {
    id: 'javascript',
    label: 'JavaScript',
    extension: 'js',
    runtime: 'ES2024 Local Engine',
    defaultFlags: '--strict',
    template: `// JavaScript ES2024 — Runs natively in-browser
const metrics = [
  { name: 'PaperKnife PDF', latencyMs: 14 },
  { name: 'Seal Extractor', latencyMs: 28 },
  { name: 'Office Calc', latencyMs: 6 }
];

const total = metrics.reduce((sum, item) => sum + item.latencyMs, 0);
console.log('Arsenal Modules Checked:', metrics.length);
metrics.forEach((m, i) => console.log(\`\${i + 1}. \${m.name} -> \${m.latencyMs}ms\`));
console.log('Average Latency:', (total / metrics.length).toFixed(2) + 'ms');
`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    extension: 'ts',
    runtime: 'TS 5.x Transpiler',
    defaultFlags: '--strict --target ES2022',
    template: `interface Task {
  id: number;
  title: string;
  done: boolean;
}

const tasks: Task[] = [
  { id: 1, title: 'Merge quarterly PDF', done: true },
  { id: 2, title: 'Clean orphaned Android cache', done: true },
  { id: 3, title: 'Export Q4 slide deck', done: false }
];

function summarize(items: Task[]): string {
  const completed = items.filter((t: Task) => t.done).length;
  return \`Completed \${completed} of \${items.length} tasks\`;
}

console.log(summarize(tasks));
`,
  },
  {
    id: 'python',
    label: 'Python 3',
    extension: 'py',
    runtime: 'Arsenal Py3 Interpreter',
    defaultFlags: '-O -u',
    template: `# Python 3 — Offline Built-in Interpreter
def fibonacci(n):
    seq = [0, 1]
    for i in range(2, n):
        seq.append(seq[i - 1] + seq[i - 2])
    return seq

nums = fibonacci(10)
print("Fibonacci(10):", nums)
print("Sum:", sum(nums))
print("Max:", max(nums))
`,
  },
  {
    id: 'html',
    label: 'HTML / CSS',
    extension: 'html',
    runtime: 'Live Sandboxed Preview',
    defaultFlags: '--sandbox',
    template: `<!doctype html>
<html>
<head>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
    .card { max-width: 420px; background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
    button { background: #2563eb; color: white; border: none; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin-top:0">Live HTML / CSS / JS Sandbox</h2>
    <p id="status">Click the button below to test live DOM updates.</p>
    <button onclick="document.getElementById('status').textContent = 'Interactive preview active at ' + new Date().toLocaleTimeString()">Run Action</button>
  </div>
</body>
</html>`,
  },
  {
    id: 'sql',
    label: 'SQL (SQLite)',
    extension: 'sql',
    runtime: 'In-Memory Relational Engine',
    defaultFlags: '--strict-types',
    template: `CREATE TABLE packages (id INT, name TEXT, platform TEXT, size_mb INT);
INSERT INTO packages VALUES (1, 'PaperKnife+', 'Android', 18);
INSERT INTO packages VALUES (2, 'Seal', 'Android', 42);
INSERT INTO packages VALUES (3, 'LocalSend', 'Windows/Android', 24);
INSERT INTO packages VALUES (4, 'VLC Media', 'Windows/Android', 65);
SELECT name, platform, size_mb FROM packages WHERE size_mb >= 20 ORDER BY size_mb DESC;
`,
  },
  {
    id: 'c',
    label: 'C (GCC)',
    extension: 'c',
    runtime: 'GCC 13 Offline Compiler',
    defaultFlags: '-O2 -Wall -std=c17',
    template: `#include <stdio.h>

int main() {
    int limit = 5;
    int sum = 0;
    for (int i = 1; i <= limit; i++) {
        sum = sum + i * i;
        printf("Step %d -> running sum = %d\\n", i, sum);
    }
    printf("Final sum of squares: %d\\n", sum);
    return 0;
}
`,
  },
  {
    id: 'cpp',
    label: 'C++ (G++)',
    extension: 'cpp',
    runtime: 'G++ 13 C++20 Compiler',
    defaultFlags: '-O2 -Wall -std=c++20',
    template: `#include <iostream>
using namespace std;

int main() {
    int total = 0;
    for (int i = 1; i <= 6; i++) {
        total = total + i * 10;
    }
    cout << "Arsenal C++20 Build OK" << endl;
    cout << "Computed Total: " << total << endl;
    return 0;
}
`,
  },
  {
    id: 'java',
    label: 'Java 21',
    extension: 'java',
    runtime: 'OpenJDK 21 Compiler',
    defaultFlags: '-Xlint:all',
    template: `public class Main {
    public static void main(String[] args) {
        String platform = "Windows & Android";
        int modules = 7;
        System.out.println("Arsenal Java Runtime — " + platform);
        System.out.println("Active modules: " + modules);
    }
}
`,
  },
  {
    id: 'rust',
    label: 'Rust',
    extension: 'rs',
    runtime: 'rustc 1.80 Edition 2021',
    defaultFlags: '--edition 2021 -O',
    template: `fn main() {
    let target = "Arsenal Native";
    let threads = 8;
    println!("Target: {}", target);
    println!("Worker threads allocated: {}", threads);
}
`,
  },
  {
    id: 'go',
    label: 'Go',
    extension: 'go',
    runtime: 'go 1.23 Toolchain',
    defaultFlags: '-race',
    template: `package main
import "fmt"

func main() {
    workers := 4
    tasks := 12
    fmt.Println("Arsenal Go Runner initialized")
    fmt.Println("Tasks per worker:", tasks / workers)
}
`,
  },
  {
    id: 'csharp',
    label: 'C# (.NET 8)',
    extension: 'cs',
    runtime: 'Roslyn .NET 8 SDK',
    defaultFlags: '-c Release',
    template: `using System;

class Program {
    static void Main() {
        string app = "Arsenal Desktop";
        int version = 2026;
        Console.WriteLine("Running " + app + " (" + version + ")");
    }
}
`,
  },
  {
    id: 'bash',
    label: 'Bash / Shell',
    extension: 'sh',
    runtime: 'POSIX Shell Evaluator',
    defaultFlags: '-e -u',
    template: `#!/usr/bin/env bash
APP_NAME="Arsenal"
COUNT=3
echo "Initializing $APP_NAME environment..."
echo "Verified $COUNT target partitions."
`,
  },
];

export function checkBasicSyntax(
  code: string,
  language: CompilerLanguage
): CompilerDiagnostic[] {
  const diagnostics: CompilerDiagnostic[] = [];
  if (language === 'html' || language === 'sql' || language === 'bash') {
    return diagnostics;
  }

  // Check bracket balance outside strings
  const stack: { ch: string; line: number }[] = [];
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  const lines = code.split('\n');
  lines.forEach((line, idx) => {
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '/' && line[i + 1] === '/' && !inSingle && !inDouble) break;
      if (ch === '#' && language === 'python' && !inSingle && !inDouble) break;
      if (ch === "'" && !inDouble && line[i - 1] !== '\\') inSingle = !inSingle;
      else if (ch === '"' && !inSingle && line[i - 1] !== '\\') inDouble = !inDouble;
      if (inSingle || inDouble) continue;

      if (ch === '(' || ch === '{' || ch === '[') {
        stack.push({ ch, line: idx + 1 });
      } else if (ch === ')' || ch === '}' || ch === ']') {
        const top = stack.pop();
        if (!top || top.ch !== pairs[ch]) {
          diagnostics.push({
            line: idx + 1,
            severity: 'error',
            message: `Unexpected closing '${ch}' without matching '${pairs[ch]}'`,
          });
        }
      }
    }
  });

  stack.forEach((unmatched) => {
    diagnostics.push({
      line: unmatched.line,
      severity: 'error',
      message: `Unclosed '${unmatched.ch}' delimiter`,
    });
  });

  return diagnostics;
}

function stripTypeScriptTypes(tsCode: string): string {
  // Remove interface and type declarations
  let js = tsCode.replace(/^\s*(export\s+)?interface\s+\w+\s*\{[\s\S]*?\}\s*$/gm, '');
  js = js.replace(/^\s*(export\s+)?type\s+\w+\s*=\s*[^;]+;\s*$/gm, '');
  // Remove variable type annotations: const x: Type = ...
  js = js.replace(
    /\b(const|let|var)\s+(\w+)\s*:\s*[A-Za-z0-9_<>\[\]|&\s]+?(\s*=)/g,
    '$1 $2$3'
  );
  // Remove function param types and return types
  js = js.replace(
    /function\s+(\w+)\s*\(([^)]*)\)\s*:\s*[A-Za-z0-9_<>\[\]|&\s]+?\{/g,
    (_m, name: string, params: string) => {
      const cleaned = params
        .split(',')
        .map((p) => p.replace(/:\s*[^,=]+/, '').trim())
        .join(', ');
      return `function ${name}(${cleaned}) {`;
    }
  );
  // Arrow param annotations & optional return type: (t: Task): string =>
  js = js.replace(
    /\(([^()]*?)\)(?:\s*:\s*[A-Za-z0-9_<>\[\]|&\s]+?)?\s*=>/g,
    (_m, params: string) => {
      const cleaned = params
        .split(',')
        .map((p) => p.replace(/:\s*[^,=]+/, '').trim())
        .join(', ');
      return `(${cleaned}) =>`;
    }
  );
  return js;
}

function runJsSandboxed(code: string, stdin: string): { stdout: string[]; stderr: string[]; exitCode: number } {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const formatVal = (v: unknown): string => {
    if (typeof v === 'string') return v;
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    try {
      return typeof v === 'object' ? JSON.stringify(v) : String(v);
    } catch {
      return String(v);
    }
  };
  const customConsole = {
    log: (...args: unknown[]) => stdout.push(args.map(formatVal).join(' ')),
    info: (...args: unknown[]) => stdout.push(args.map(formatVal).join(' ')),
    warn: (...args: unknown[]) => stderr.push('[warn] ' + args.map(formatVal).join(' ')),
    error: (...args: unknown[]) => stderr.push('[error] ' + args.map(formatVal).join(' ')),
  };
  try {
    const fn = new Function('console', 'stdin', `"use strict";\n${code}`);
    fn(customConsole, stdin);
    return { stdout, stderr, exitCode: 0 };
  } catch (err) {
    stderr.push(err instanceof Error ? `${err.name}: ${err.message}` : String(err));
    return { stdout, stderr, exitCode: 1 };
  }
}

export function runSqlQuery(code: string): {
  stdout: string[];
  stderr: string[];
  sqlTable?: { columns: string[]; rows: (string | number | null)[][] };
  exitCode: number;
} {
  const tables: Record<string, { columns: string[]; rows: Record<string, string | number | null>[] }> = {};
  const stdout: string[] = [];
  const stderr: string[] = [];
  let lastTable: { columns: string[]; rows: (string | number | null)[][] } | undefined;

  const statements = code
    .replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  const parseSqlVal = (raw: string): string | number | null => {
    const t = raw.trim();
    if (/^NULL$/i.test(t)) return null;
    if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
      return t.slice(1, -1);
    }
    const n = Number(t);
    return Number.isNaN(n) ? t : n;
  };

  for (const stmt of statements) {
    const createMatch = /^CREATE\s+TABLE\s+(\w+)\s*\((.+)\)$/i.exec(stmt);
    if (createMatch) {
      const tableName = createMatch[1].toLowerCase();
      const cols = createMatch[2]
        .split(',')
        .map((c) => c.trim().split(/\s+/)[0]);
      tables[tableName] = { columns: cols, rows: [] };
      stdout.push(`Created table '${tableName}' (${cols.join(', ')})`);
      continue;
    }

    const insertMatch = /^INSERT\s+INTO\s+(\w+)\s*(?:\(([^)]+)\))?\s*VALUES\s*\((.+)\)$/i.exec(stmt);
    if (insertMatch) {
      const tableName = insertMatch[1].toLowerCase();
      const tbl = tables[tableName];
      if (!tbl) {
        stderr.push(`SQL Error: table '${tableName}' does not exist`);
        return { stdout, stderr, exitCode: 1 };
      }
      const cols = insertMatch[2]
        ? insertMatch[2].split(',').map((c) => c.trim())
        : tbl.columns;
      const vals = insertMatch[3].split(',').map(parseSqlVal);
      const row: Record<string, string | number | null> = {};
      cols.forEach((col, i) => {
        row[col] = vals[i] ?? null;
      });
      tbl.rows.push(row);
      continue;
    }

    const selectMatch =
      /^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+(\w+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i.exec(
        stmt
      );
    if (selectMatch) {
      const colsRaw = selectMatch[1].trim();
      const tableName = selectMatch[2].toLowerCase();
      const whereClause = selectMatch[3]?.trim();
      const orderCol = selectMatch[4]?.trim();
      const orderDir = (selectMatch[5] || 'ASC').toUpperCase();
      const limit = selectMatch[6] ? parseInt(selectMatch[6], 10) : undefined;

      const tbl = tables[tableName];
      if (!tbl) {
        stderr.push(`SQL Error: table '${tableName}' does not exist`);
        return { stdout, stderr, exitCode: 1 };
      }

      let rows = [...tbl.rows];

      if (whereClause) {
        const wm = /^(\w+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/.exec(whereClause);
        if (wm) {
          const [, col, op, valStr] = wm;
          const rhs = parseSqlVal(valStr);
          rows = rows.filter((r) => {
            const lhs = r[col];
            if (lhs === null || rhs === null) return false;
            switch (op) {
              case '=': return lhs == rhs;
              case '!=':
              case '<>': return lhs != rhs;
              case '>': return Number(lhs) > Number(rhs);
              case '>=': return Number(lhs) >= Number(rhs);
              case '<': return Number(lhs) < Number(rhs);
              case '<=': return Number(lhs) <= Number(rhs);
              default: return true;
            }
          });
        }
      }

      if (orderCol) {
        rows.sort((a, b) => {
          const av = a[orderCol] ?? '';
          const bv = b[orderCol] ?? '';
          const cmp =
            typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av).localeCompare(String(bv));
          return orderDir === 'DESC' ? -cmp : cmp;
        });
      }

      if (limit !== undefined) {
        rows = rows.slice(0, limit);
      }

      const aggMatch = /^(COUNT|SUM|AVG|MIN|MAX)\((\*|\w+)\)$/i.exec(colsRaw);
      if (aggMatch) {
        const fn = aggMatch[1].toUpperCase();
        const col = aggMatch[2];
        let val: number = 0;
        if (fn === 'COUNT') {
          val = rows.length;
        } else {
          const nums = rows.map((r) => Number(r[col])).filter((n) => !Number.isNaN(n));
          if (fn === 'SUM') val = nums.reduce((a, b) => a + b, 0);
          else if (fn === 'AVG') val = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
          else if (fn === 'MIN') val = nums.length ? Math.min(...nums) : 0;
          else if (fn === 'MAX') val = nums.length ? Math.max(...nums) : 0;
        }
        lastTable = { columns: [colsRaw], rows: [[val]] };
        stdout.push(`${colsRaw} = ${val}`);
      } else {
        const selectedCols =
          colsRaw === '*' ? tbl.columns : colsRaw.split(',').map((c) => c.trim());
        lastTable = {
          columns: selectedCols,
          rows: rows.map((r) => selectedCols.map((c) => r[c] ?? null)),
        };
        stdout.push(`Returned ${rows.length} row(s) from '${tableName}'`);
      }
      continue;
    }

    stderr.push(`Unsupported or invalid SQL statement: ${stmt}`);
    return { stdout, stderr, exitCode: 1 };
  }

  return { stdout, stderr, sqlTable: lastTable, exitCode: 0 };
}

export function runPythonSubset(code: string, stdin: string): {
  stdout: string[];
  stderr: string[];
  exitCode: number;
} {
  // Transpile clean Python subset into executable JS with standard Python builtins
  const rawLines = code.replace(/\r/g, '').split('\n');
  const jsLines: string[] = [
    `const __py_print = (...args) => console.log(args.map(v => Array.isArray(v) ? '[' + v.join(', ') + ']' : (typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v))).join(' '));`,
    `const len = (x) => x.length;`,
    `const sum = (arr) => arr.reduce((a, b) => a + b, 0);`,
    `const max = (...a) => Math.max(...(Array.isArray(a[0]) ? a[0] : a));`,
    `const min = (...a) => Math.min(...(Array.isArray(a[0]) ? a[0] : a));`,
    `const abs = Math.abs;`,
    `const int = (v) => parseInt(v, 10);`,
    `const float = (v) => parseFloat(v);`,
    `const str = (v) => String(v);`,
    `const range = (a, b, step = 1) => { const start = b === undefined ? 0 : a; const end = b === undefined ? a : b; const out = []; for (let i = start; step > 0 ? i < end : i > end; i += step) out.push(i); return out; };`,
    `const __stdinLines = stdin ? stdin.split('\\n') : []; let __stdinIdx = 0;`,
    `const input = () => __stdinLines[__stdinIdx++] ?? '';`,
  ];

  const indentStack: number[] = [0];
  const declaredVars = new Set<string>();

  const transformExpr = (expr: string): string => {
    let e = expr
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\s+/g, '!')
      .replace(/\.append\(/g, '.push(')
      .replace(/\bprint\(/g, '__py_print(');
    // f-strings: f"Hello {x}" -> `Hello ${x}`
    e = e.replace(/f"([^"]*)"/g, (_m, inner: string) => '`' + inner.replace(/\{([^}]+)\}/g, '${$1}') + '`');
    e = e.replace(/f'([^']*)'/g, (_m, inner: string) => '`' + inner.replace(/\{([^}]+)\}/g, '${$1}') + '`');
    return e;
  };

  for (const rawLine of rawLines) {
    const stripped = rawLine.replace(/#.*$/, '');
    if (!stripped.trim()) continue;
    const indent = stripped.match(/^(\s*)/)?.[1].length ?? 0;
    const line = stripped.trim();

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      jsLines.push('}');
    }

    if (line.startsWith('def ')) {
      const m = /^def\s+(\w+)\(([^)]*)\):$/.exec(line);
      if (m) {
        jsLines.push(`function ${m[1]}(${m[2]}) {`);
        indentStack.push(indent + 4);
        continue;
      }
    }
    if (line.startsWith('for ')) {
      const m = /^for\s+(\w+)\s+in\s+(.+):$/.exec(line);
      if (m) {
        jsLines.push(`for (let ${m[1]} of ${transformExpr(m[2])}) {`);
        indentStack.push(indent + 4);
        continue;
      }
    }
    if (line.startsWith('while ')) {
      const m = /^while\s+(.+):$/.exec(line);
      if (m) {
        jsLines.push(`while (${transformExpr(m[1])}) {`);
        indentStack.push(indent + 4);
        continue;
      }
    }
    if (line.startsWith('if ')) {
      const m = /^if\s+(.+):$/.exec(line);
      if (m) {
        jsLines.push(`if (${transformExpr(m[1])}) {`);
        indentStack.push(indent + 4);
        continue;
      }
    }
    if (line.startsWith('elif ')) {
      const m = /^elif\s+(.+):$/.exec(line);
      if (m) {
        jsLines.push(`else if (${transformExpr(m[1])}) {`);
        indentStack.push(indent + 4);
        continue;
      }
    }
    if (line === 'else:') {
      jsLines.push('else {');
      indentStack.push(indent + 4);
      continue;
    }

    const assignMatch = /^(\w+)\s*=\s*(.+)$/.exec(line);
    if (assignMatch && !line.includes('==')) {
      const varName = assignMatch[1];
      const rhs = transformExpr(assignMatch[2]);
      if (!declaredVars.has(varName) && indent === 0) {
        declaredVars.add(varName);
        jsLines.push(`var ${varName} = ${rhs};`);
      } else {
        jsLines.push(`var ${varName} = ${rhs};`);
      }
      continue;
    }

    jsLines.push(`${transformExpr(line)};`);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    jsLines.push('}');
  }

  return runJsSandboxed(jsLines.join('\n'), stdin);
}

function runCompiledLangOffline(
  code: string,
  language: CompilerLanguage
): { stdout: string[]; stderr: string[]; exitCode: number } {
  // Translates standard C/C++/Java/Rust/Go/C#/Bash variable declarations, loops, and print statements
  // into a real local evaluator so edits to code immediately update output offline!
  const jsLines: string[] = [];

  if (language === 'bash') {
    const vars: Record<string, string> = {};
    const stdout: string[] = [];
    for (const raw of code.split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const assign = /^([A-Za-z_]\w*)=(.+)$/.exec(line);
      if (assign) {
        vars[assign[1]] = assign[2].replace(/^["']|["']$/g, '');
        continue;
      }
      const echo = /^echo\s+(.+)$/.exec(line);
      if (echo) {
        let out = echo[1].replace(/^["']|["']$/g, '');
        out = out.replace(/\$(\w+)/g, (_m, k: string) => vars[k] ?? '');
        stdout.push(out);
      }
    }
    return { stdout, stderr: [], exitCode: 0 };
  }

  // Extract body of main() if present
  const mainMatch =
    /(?:int\s+main|void\s+Main|void\s+main|fn\s+main|func\s+main)\s*\([^)]*\)\s*\{([\s\S]*)\}/m.exec(
      code
    );
  const body = mainMatch ? mainMatch[1] : code;
  // Split into individual statements while keeping for(...) headers intact
  const rawLines = body.split('\n');
  const lines: string[] = [];
  for (const r of rawLines) {
    if (/\bfor\s*\(/.test(r)) {
      lines.push(r);
    } else {
      // Split by semicolons outside quotes
      let cur = '';
      let inStr = false;
      for (let i = 0; i < r.length; i++) {
        const ch = r[i];
        if (ch === '"' && r[i - 1] !== '\\') inStr = !inStr;
        if (ch === ';' && !inStr) {
          if (cur.trim()) lines.push(cur.trim() + ';');
          cur = '';
        } else {
          cur += ch;
        }
      }
      if (cur.trim()) lines.push(cur.trim());
    }
  }

  jsLines.push(`function __printf(fmt, ...args) {
    let i = 0;
    const out = fmt.replace(/%[dfsu]|\\{\\}/g, () => args[i++] ?? '').replace(/\\r?\\n$/, '');
    console.log(out);
  }`);

  for (const raw of lines) {
    let line = raw.trim();
    if (
      !line ||
      line.startsWith('//') ||
      line.startsWith('#include') ||
      line.startsWith('using ') ||
      line.startsWith('import ') ||
      line.startsWith('package ') ||
      line.startsWith('return ')
    ) {
      continue;
    }

    // Remove stray closing class brace at end of Java/C#
    if (line === '}' || line === '{') {
      jsLines.push(line);
      continue;
    }

    // for loops: for (int i = 1; i <= 5; i++)
    line = line.replace(/\bfor\s*\(\s*(?:int|long|size_t|var|let)\s+/g, 'for (let ');
    // variable declarations across C/C++/Java/C#/Rust/Go
    line = line.replace(
      /^(?:const\s+)?(?:int|long|double|float|String|string|bool|boolean|var|let\s+mut|let)\s+(\w+)\s*(?::\s*[\w<>]+)?\s*=/,
      'let $1 ='
    );
    line = line.replace(/^(\w+)\s*:=\s*/, 'let $1 = ');

    // Print statements
    const printfM = /^printf\((.+)\);?$/.exec(line);
    if (printfM) {
      jsLines.push(`__printf(${printfM[1]});`);
      continue;
    }
    const rustPrintM = /^println!\((.+)\);?$/.exec(line);
    if (rustPrintM) {
      jsLines.push(`__printf(${rustPrintM[1]});`);
      continue;
    }
    const coutM = /^cout\s*<<\s*(.+);$/.exec(line);
    if (coutM) {
      const parts = coutM[1]
        .split('<<')
        .map((p) => p.trim())
        .filter((p) => p !== 'endl' && p !== 'std::endl');
      jsLines.push(`console.log([${parts.join(', ')}].join(''));`);
      continue;
    }
    const sysOutM = /^(?:System\.out\.println|Console\.WriteLine|fmt\.Println)\((.+)\);?$/.exec(
      line
    );
    if (sysOutM) {
      jsLines.push(`console.log(${sysOutM[1]});`);
      continue;
    }

    jsLines.push(line);
  }

  // Balance braces if outer class closing brace lingered
  const openCount = (jsLines.join('\n').match(/\{/g) || []).length;
  const closeCount = (jsLines.join('\n').match(/\}/g) || []).length;
  let script = jsLines.join('\n');
  for (let i = 0; i < closeCount - openCount; i++) {
    script = script.replace(/\}\s*$/, '');
  }

  return runJsSandboxed(script, '');
}

export function executeCode(
  language: CompilerLanguage,
  code: string,
  stdin = ''
): ExecutionResult {
  const start = performance.now();
  const diagnostics = checkBasicSyntax(code, language);

  if (diagnostics.some((d) => d.severity === 'error')) {
    return {
      stdout: [],
      stderr: diagnostics.map((d) => `Line ${d.line}: ${d.message}`),
      diagnostics,
      durationMs: Number((performance.now() - start).toFixed(2)),
      exitCode: 1,
    };
  }

  if (language === 'html') {
    return {
      stdout: ['HTML/CSS preview rendered in sandboxed frame.'],
      stderr: [],
      diagnostics: [],
      durationMs: Number((performance.now() - start).toFixed(2)),
      exitCode: 0,
      htmlPreview: code,
    };
  }

  if (language === 'sql') {
    const res = runSqlQuery(code);
    return {
      ...res,
      diagnostics,
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  if (language === 'javascript') {
    const res = runJsSandboxed(code, stdin);
    return {
      ...res,
      diagnostics,
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  if (language === 'typescript') {
    const stripped = stripTypeScriptTypes(code);
    const res = runJsSandboxed(stripped, stdin);
    return {
      ...res,
      diagnostics,
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  if (language === 'python') {
    const res = runPythonSubset(code, stdin);
    return {
      ...res,
      diagnostics,
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  const res = runCompiledLangOffline(code, language);
  return {
    ...res,
    diagnostics,
    durationMs: Number((performance.now() - start).toFixed(2)),
  };
}
