export interface CellData {
  raw: string;
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  format?: 'general' | 'currency' | 'percent' | 'number';
  bg?: string;
}

export type SheetCells = Record<string, CellData>;

export function colIndexToLetter(index: number): string {
  let result = '';
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function letterToColIndex(col: string): number {
  let index = 0;
  const upper = col.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    index = index * 26 + (upper.charCodeAt(i) - 64);
  }
  return index - 1;
}

export function parseCellRef(ref: string): { col: number; row: number } | null {
  const m = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!m) return null;
  const col = letterToColIndex(m[1]);
  const row = parseInt(m[2], 10) - 1;
  if (row < 0 || col < 0) return null;
  return { col, row };
}

export function expandRange(startRef: string, endRef: string): string[] {
  const s = parseCellRef(startRef);
  const e = parseCellRef(endRef);
  if (!s || !e) return [];
  const minC = Math.min(s.col, e.col);
  const maxC = Math.max(s.col, e.col);
  const minR = Math.min(s.row, e.row);
  const maxR = Math.max(s.row, e.row);
  const refs: string[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      refs.push(`${colIndexToLetter(c)}${r + 1}`);
    }
  }
  return refs;
}

function splitTopLevelArgs(argStr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let inQuotes = false;
  let current = '';
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if (!inQuotes && ch === '(') {
      depth++;
      current += ch;
    } else if (!inQuotes && ch === ')') {
      depth--;
      current += ch;
    } else if (!inQuotes && depth === 0 && ch === ',') {
      args.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) {
    args.push(current.trim());
  }
  return args;
}

function evalSimpleExpression(expr: string): number | string | boolean {
  const trimmed = expr.trim();
  if (/^".*"$/.test(trimmed)) {
    return trimmed.slice(1, -1);
  }
  if (trimmed.toUpperCase() === 'TRUE') return true;
  if (trimmed.toUpperCase() === 'FALSE') return false;

  // Handle comparison operators at top level
  const compMatch = /^(.+?)(<=|>=|<>|!=|=|<|>)(.+)$/.exec(trimmed);
  if (compMatch && !trimmed.startsWith('(')) {
    const left = evalSimpleExpression(compMatch[1]);
    const op = compMatch[2];
    const right = evalSimpleExpression(compMatch[3]);
    const lNum = typeof left === 'number' ? left : Number(left);
    const rNum = typeof right === 'number' ? right : Number(right);
    const bothNum = !Number.isNaN(lNum) && !Number.isNaN(rNum) && left !== '' && right !== '';
    switch (op) {
      case '=':
        return bothNum ? lNum === rNum : String(left) === String(right);
      case '!=':
      case '<>':
        return bothNum ? lNum !== rNum : String(left) !== String(right);
      case '<':
        return bothNum ? lNum < rNum : String(left) < String(right);
      case '<=':
        return bothNum ? lNum <= rNum : String(left) <= String(right);
      case '>':
        return bothNum ? lNum > rNum : String(left) > String(right);
      case '>=':
        return bothNum ? lNum >= rNum : String(left) >= String(right);
    }
  }

  // Safe recursive-descent arithmetic parser: + - * / ^ ()
  let pos = 0;
  const s = trimmed;

  const skipWs = () => {
    while (pos < s.length && /\s/.test(s[pos])) pos++;
  };

  const parseExpr = (): number => {
    let val = parseTerm();
    skipWs();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
      skipWs();
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    skipWs();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const rhs = parsePower();
      if (op === '/') {
        if (rhs === 0) throw new Error('#DIV/0!');
        val = val / rhs;
      } else {
        val = val * rhs;
      }
      skipWs();
    }
    return val;
  };

  const parsePower = (): number => {
    let val = parseUnary();
    skipWs();
    if (pos < s.length && s[pos] === '^') {
      pos++;
      const rhs = parsePower();
      val = Math.pow(val, rhs);
    }
    return val;
  };

  const parseUnary = (): number => {
    skipWs();
    if (s[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (s[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    skipWs();
    if (s[pos] === '(') {
      pos++;
      const val = parseExpr();
      skipWs();
      if (s[pos] !== ')') throw new Error('#ERROR!');
      pos++;
      return val;
    }
    const start = pos;
    while (pos < s.length && /[\d.]/.test(s[pos])) pos++;
    if (pos === start) {
      throw new Error('#ERROR!');
    }
    const num = Number(s.slice(start, pos));
    if (Number.isNaN(num)) throw new Error('#VALUE!');
    return num;
  };

  const result = parseExpr();
  skipWs();
  if (pos !== s.length) throw new Error('#ERROR!');
  return result;
}

export function evaluateCell(
  ref: string,
  cells: SheetCells,
  visiting: Set<string> = new Set()
): string | number {
  const key = ref.toUpperCase();
  if (visiting.has(key)) return '#CYCLE!';
  const cell = cells[key];
  if (!cell || cell.raw === '') return '';
  const raw = cell.raw.trim();

  if (!raw.startsWith('=')) {
    const num = Number(raw);
    if (raw !== '' && !Number.isNaN(num) && /^-?\d+(\.\d+)?$/.test(raw)) {
      return num;
    }
    return raw;
  }

  const nextVisiting = new Set(visiting);
  nextVisiting.add(key);

  try {
    const res = evaluateFormulaString(raw.slice(1), cells, nextVisiting);
    if (typeof res === 'boolean') return res ? 'TRUE' : 'FALSE';
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '#ERROR!';
    return msg.startsWith('#') ? msg : '#ERROR!';
  }
}

function collectNumericValues(
  arg: string,
  cells: SheetCells,
  visiting: Set<string>
): number[] {
  const rangeMatch = /^([A-Za-z]+\d+):([A-Za-z]+\d+)$/.exec(arg.trim());
  if (rangeMatch) {
    const refs = expandRange(rangeMatch[1], rangeMatch[2]);
    const nums: number[] = [];
    for (const r of refs) {
      const v = evaluateCell(r, cells, visiting);
      if (typeof v === 'string' && v.startsWith('#')) throw new Error(v);
      if (typeof v === 'number' && !Number.isNaN(v)) nums.push(v);
    }
    return nums;
  }
  const v = evaluateFormulaString(arg, cells, visiting);
  if (typeof v === 'number' && !Number.isNaN(v)) return [v];
  const parsed = Number(v);
  return !Number.isNaN(parsed) && v !== '' ? [parsed] : [];
}

function evaluateFormulaString(
  formula: string,
  cells: SheetCells,
  visiting: Set<string>
): string | number | boolean {
  let expr = formula.trim();

  // Iteratively resolve innermost function calls like SUM(A1:A5) or IF(A1>10, "Yes", "No")
  const fnRegex = /([A-Za-z]+)\(([^()]*)\)/;
  let guard = 0;
  while (fnRegex.test(expr) && guard < 32) {
    guard++;
    expr = expr.replace(fnRegex, (_match, fnNameRaw: string, argsRaw: string) => {
      const fn = fnNameRaw.toUpperCase();
      const args = splitTopLevelArgs(argsRaw);

      if (fn === 'IF') {
        if (args.length < 2) throw new Error('#ARGS!');
        const cond = evaluateFormulaString(args[0], cells, visiting);
        const truthy = cond === true || (typeof cond === 'number' && cond !== 0) || cond === 'TRUE';
        const chosen = truthy ? args[1] : (args[2] ?? 'FALSE');
        const val = evaluateFormulaString(chosen, cells, visiting);
        return typeof val === 'string' ? `"${val}"` : String(val);
      }

      if (fn === 'CONCAT') {
        const joined = args
          .map((a) => String(evaluateFormulaString(a, cells, visiting)))
          .join('');
        return `"${joined}"`;
      }

      if (fn === 'UPPER' || fn === 'LOWER') {
        const val = String(evaluateFormulaString(args[0] ?? '""', cells, visiting));
        return `"${fn === 'UPPER' ? val.toUpperCase() : val.toLowerCase()}"`;
      }

      if (fn === 'LEN') {
        const val = String(evaluateFormulaString(args[0] ?? '""', cells, visiting));
        return String(val.length);
      }

      if (fn === 'COUNTA') {
        let count = 0;
        for (const a of args) {
          const rm = /^([A-Za-z]+\d+):([A-Za-z]+\d+)$/.exec(a.trim());
          if (rm) {
            for (const r of expandRange(rm[1], rm[2])) {
              const v = evaluateCell(r, cells, visiting);
              if (v !== '') count++;
            }
          } else {
            const v = evaluateFormulaString(a, cells, visiting);
            if (v !== '') count++;
          }
        }
        return String(count);
      }

      const nums = args.flatMap((a) => collectNumericValues(a, cells, visiting));

      switch (fn) {
        case 'SUM':
          return String(nums.reduce((acc, n) => acc + n, 0));
        case 'AVERAGE':
        case 'AVG':
          if (nums.length === 0) throw new Error('#DIV/0!');
          return String(nums.reduce((acc, n) => acc + n, 0) / nums.length);
        case 'MIN':
          return nums.length === 0 ? '0' : String(Math.min(...nums));
        case 'MAX':
          return nums.length === 0 ? '0' : String(Math.max(...nums));
        case 'COUNT':
          return String(nums.length);
        case 'PRODUCT':
          return nums.length === 0 ? '0' : String(nums.reduce((acc, n) => acc * n, 1));
        case 'MEDIAN': {
          if (nums.length === 0) return '0';
          const sorted = [...nums].sort((a, b) => a - b);
          const mid = Math.floor(sorted.length / 2);
          return String(
            sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
          );
        }
        case 'ROUND': {
          const val = nums[0] ?? 0;
          const digits = nums[1] ?? 0;
          const factor = Math.pow(10, digits);
          return String(Math.round(val * factor) / factor);
        }
        case 'ABS':
          return String(Math.abs(nums[0] ?? 0));
        case 'SQRT': {
          const val = nums[0] ?? 0;
          if (val < 0) throw new Error('#NUM!');
          return String(Math.sqrt(val));
        }
        case 'POWER':
          return String(Math.pow(nums[0] ?? 0, nums[1] ?? 1));
        default:
          throw new Error('#NAME?');
      }
    });
  }

  // Replace standalone cell references outside quotes
  const parts = expr.split(/(".*?")/g);
  const resolved = parts
    .map((part) => {
      if (part.startsWith('"') && part.endsWith('"')) return part;
      return part.replace(/\b([A-Za-z]+\d+)\b/g, (cellRef) => {
        const val = evaluateCell(cellRef, cells, visiting);
        if (typeof val === 'string' && val.startsWith('#')) throw new Error(val);
        if (val === '') return '0';
        if (typeof val === 'number') return String(val);
        return `"${val}"`;
      });
    })
    .join('');

  return evalSimpleExpression(resolved);
}

export function formatCellValue(
  value: string | number,
  format: CellData['format'] = 'general'
): string {
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '#NUM!';
  switch (format) {
    case 'currency':
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    case 'percent':
      return `${(value * 100).toFixed(1)}%`;
    case 'number':
      return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    default:
      return Number.isInteger(value) ? String(value) : Number(value.toFixed(4)).toString();
  }
}

export function exportSheetToCSV(cells: SheetCells, cols: number, rows: number): string {
  const lines: string[] = [];
  for (let r = 0; r < rows; r++) {
    const rowVals: string[] = [];
    let hasData = false;
    for (let c = 0; c < cols; c++) {
      const ref = `${colIndexToLetter(c)}${r + 1}`;
      const val = evaluateCell(ref, cells);
      const str = String(val);
      if (str !== '') hasData = true;
      rowVals.push(str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str);
    }
    if (hasData) {
      lines.push(rowVals.join(','));
    }
  }
  return lines.join('\n');
}

export function parseCSVToSheet(csvText: string): SheetCells {
  const cells: SheetCells = {};
  const lines = csvText.replace(/\r/g, '').split('\n');
  lines.forEach((line, r) => {
    if (!line.trim()) return;
    const values: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        values.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    values.push(cur);
    values.forEach((v, c) => {
      if (v.trim() !== '') {
        cells[`${colIndexToLetter(c)}${r + 1}`] = { raw: v.trim(), bold: r === 0 };
      }
    });
  });
  return cells;
}
