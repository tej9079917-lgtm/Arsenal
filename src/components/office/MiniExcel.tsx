import React, { useEffect, useMemo, useState } from 'react';
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Download,
  Upload,
  Plus,
  BarChart3,
  ArrowUpDown,
} from 'lucide-react';
import {
  colIndexToLetter,
  evaluateCell,
  exportSheetToCSV,
  formatCellValue,
  parseCSVToSheet,
  type CellData,
  type SheetCells,
} from '../../utils/spreadsheet';
import { triggerBlobDownload } from '../../utils/pdfEngine';

interface SheetTab {
  id: string;
  name: string;
  cells: SheetCells;
}

const DEFAULT_SHEETS: SheetTab[] = [
  {
    id: 'sheet-budget',
    name: 'Q4 Hardware Budget',
    cells: {
      A1: { raw: 'Item', bold: true },
      B1: { raw: 'Units', bold: true, align: 'right' },
      C1: { raw: 'Unit Cost', bold: true, align: 'right' },
      D1: { raw: 'Total', bold: true, align: 'right' },
      E1: { raw: 'Status', bold: true },
      A2: { raw: 'Windows Workstation' },
      B2: { raw: '3', align: 'right' },
      C2: { raw: '1450', format: 'currency', align: 'right' },
      D2: { raw: '=B2*C2', format: 'currency', align: 'right' },
      E2: { raw: '=IF(D2>4000, "CapEx", "Standard")' },
      A3: { raw: 'Android Test Phones' },
      B3: { raw: '6', align: 'right' },
      C3: { raw: '420', format: 'currency', align: 'right' },
      D3: { raw: '=B3*C3', format: 'currency', align: 'right' },
      E3: { raw: '=IF(D3>4000, "CapEx", "Standard")' },
      A4: { raw: 'NVMe Offline Drives' },
      B4: { raw: '8', align: 'right' },
      C4: { raw: '135', format: 'currency', align: 'right' },
      D4: { raw: '=B4*C4', format: 'currency', align: 'right' },
      E4: { raw: '=IF(D4>4000, "CapEx", "Standard")' },
      A5: { raw: 'USB-C Docks' },
      B5: { raw: '5', align: 'right' },
      C5: { raw: '89', format: 'currency', align: 'right' },
      D5: { raw: '=B5*C5', format: 'currency', align: 'right' },
      E5: { raw: '=IF(D5>4000, "CapEx", "Standard")' },
      A7: { raw: 'Grand Total', bold: true },
      B7: { raw: '=SUM(B2:B5)', bold: true, align: 'right' },
      C7: { raw: '=AVERAGE(C2:C5)', bold: true, format: 'currency', align: 'right' },
      D7: { raw: '=SUM(D2:D5)', bold: true, format: 'currency', align: 'right' },
      E7: { raw: '=COUNT(D2:D5)', bold: true, align: 'right' },
    },
  },
];

export const MiniExcel: React.FC = () => {
  const [sheets, setSheets] = useState<SheetTab[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_office_excel_sheets');
      return saved ? JSON.parse(saved) : DEFAULT_SHEETS;
    } catch {
      return DEFAULT_SHEETS;
    }
  });
  const [activeSheetId, setActiveSheetId] = useState<string>(() => sheets[0]?.id ?? 'sheet-budget');
  const [selectedRef, setSelectedRef] = useState<string>('D7');
  const [numCols, setNumCols] = useState<number>(8);
  const [numRows, setNumRows] = useState<number>(16);
  const [showChart, setShowChart] = useState<boolean>(true);

  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? sheets[0];
  const activeCell = activeSheet.cells[selectedRef] ?? { raw: '' };

  useEffect(() => {
    localStorage.setItem('arsenal_office_excel_sheets', JSON.stringify(sheets));
  }, [sheets]);

  const updateCell = (ref: string, patch: Partial<CellData>) => {
    setSheets((prev) =>
      prev.map((sh) => {
        if (sh.id !== activeSheet.id) return sh;
        const current = sh.cells[ref] ?? { raw: '' };
        return {
          ...sh,
          cells: {
            ...sh.cells,
            [ref]: { ...current, ...patch },
          },
        };
      })
    );
  };

  const handleSortBySelectedCol = () => {
    const colLetter = selectedRef.replace(/\d+$/, '');
    const dataRows: { rowIdx: number; sortVal: string | number }[] = [];
    for (let r = 2; r <= numRows; r++) {
      const hasAny = Array.from({ length: numCols }, (_, c) => {
        const ref = `${colIndexToLetter(c)}${r}`;
        return activeSheet.cells[ref]?.raw ?? '';
      }).some((v) => v !== '');
      if (hasAny) {
        dataRows.push({
          rowIdx: r,
          sortVal: evaluateCell(`${colLetter}${r}`, activeSheet.cells),
        });
      }
    }
    dataRows.sort((a, b) => {
      if (typeof a.sortVal === 'number' && typeof b.sortVal === 'number') {
        return b.sortVal - a.sortVal;
      }
      return String(a.sortVal).localeCompare(String(b.sortVal));
    });

    const nextCells: SheetCells = {};
    // Keep header row 1
    for (let c = 0; c < numCols; c++) {
      const ref = `${colIndexToLetter(c)}1`;
      if (activeSheet.cells[ref]) nextCells[ref] = activeSheet.cells[ref];
    }
    dataRows.forEach((entry, idx) => {
      const targetRow = idx + 2;
      for (let c = 0; c < numCols; c++) {
        const srcRef = `${colIndexToLetter(c)}${entry.rowIdx}`;
        const dstRef = `${colIndexToLetter(c)}${targetRow}`;
        if (activeSheet.cells[srcRef]) nextCells[dstRef] = activeSheet.cells[srcRef];
      }
    });
    setSheets((prev) =>
      prev.map((sh) => (sh.id === activeSheet.id ? { ...sh, cells: nextCells } : sh))
    );
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCSVToSheet(text);
    const ns: SheetTab = {
      id: `sheet-${Date.now()}`,
      name: file.name.replace(/\.csv$/i, ''),
      cells: parsed,
    };
    setSheets((prev) => [...prev, ns]);
    setActiveSheetId(ns.id);
    setSelectedRef('A1');
    e.target.value = '';
  };

  const handleExportCsv = () => {
    const csv = exportSheetToCSV(activeSheet.cells, numCols, numRows);
    triggerBlobDownload(csv, `${activeSheet.name.replace(/\s+/g, '_')}.csv`, 'text/csv;charset=utf-8');
  };

  const handleExportXls = () => {
    let html = '<table>';
    for (let r = 1; r <= numRows; r++) {
      html += '<tr>';
      for (let c = 0; c < numCols; c++) {
        const ref = `${colIndexToLetter(c)}${r}`;
        const val = evaluateCell(ref, activeSheet.cells);
        html += `<td>${String(val)}</td>`;
      }
      html += '</tr>';
    }
    html += '</table>';
    triggerBlobDownload(
      html,
      `${activeSheet.name.replace(/\s+/g, '_')}.xls`,
      'application/vnd.ms-excel'
    );
  };

  // Extract chart series from Col A labels & first numeric column (prefer D, fallback B/C)
  const chartData = useMemo(() => {
    const bars: { label: string; value: number }[] = [];
    for (let r = 2; r <= Math.min(numRows, 10); r++) {
      const label = String(evaluateCell(`A${r}`, activeSheet.cells));
      if (!label || /total/i.test(label)) continue;
      const candD = evaluateCell(`D${r}`, activeSheet.cells);
      const candB = evaluateCell(`B${r}`, activeSheet.cells);
      const val = typeof candD === 'number' ? candD : typeof candB === 'number' ? candB : NaN;
      if (!Number.isNaN(val) && val > 0) {
        bars.push({ label, value: val });
      }
    }
    return bars;
  }, [activeSheet.cells, numRows]);

  const maxChartVal = Math.max(1, ...chartData.map((b) => b.value));

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Toggle bold cell"
            onClick={() => updateCell(selectedRef, { bold: !activeCell.bold })}
            className={`p-2 rounded-md ${
              activeCell.bold
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Toggle italic cell"
            onClick={() => updateCell(selectedRef, { italic: !activeCell.italic })}
            className={`p-2 rounded-md ${
              activeCell.italic
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Italic className="w-4 h-4" />
          </button>
          {(
            [
              { align: 'left', icon: AlignLeft },
              { align: 'center', icon: AlignCenter },
              { align: 'right', icon: AlignRight },
            ] as const
          ).map((a) => {
            const Icon = a.icon;
            return (
              <button
                key={a.align}
                type="button"
                aria-label={`Align ${a.align}`}
                onClick={() => updateCell(selectedRef, { align: a.align })}
                className={`p-2 rounded-md ${
                  activeCell.align === a.align
                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          <select
            aria-label="Cell number format"
            value={activeCell.format ?? 'general'}
            onChange={(e) =>
              updateCell(selectedRef, { format: e.target.value as CellData['format'] })
            }
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          >
            <option value="general">General</option>
            <option value="currency">$ Currency</option>
            <option value="percent">% Percent</option>
            <option value="number">0.00 Number</option>
          </select>

          <button
            type="button"
            onClick={handleSortBySelectedCol}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Sort Col
          </button>
          <button
            type="button"
            onClick={() => setShowChart((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Chart
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNumRows((r) => r + 5)}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            +5 Rows
          </button>
          <button
            type="button"
            onClick={() => setNumCols((c) => Math.min(26, c + 2))}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            +2 Cols
          </button>
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
            <Upload className="w-3.5 h-3.5" />
            Import CSV
            <input type="file" accept=".csv,text/csv" onChange={handleCsvImport} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportXls}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            .XLS
          </button>
        </div>
      </div>

      {/* Formula Bar */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex items-center gap-2.5">
        <div className="px-3 py-1.5 rounded-md bg-slate-100 dark:bg-slate-900 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 min-w-[54px] text-center">
          {selectedRef}
        </div>
        <span className="font-mono text-xs font-semibold text-slate-400 select-none">fx</span>
        <input
          aria-label="Formula bar"
          type="text"
          value={activeCell.raw}
          onChange={(e) => updateCell(selectedRef, { raw: e.target.value })}
          placeholder="Enter value or formula (e.g. =SUM(D2:D5), =AVERAGE(B2:B5), =IF(D2>1000, &quot;High&quot;, &quot;Low&quot;))"
          className="flex-1 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {activeCell.raw.trim().startsWith('=') && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
            <span className="text-slate-400">=</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {formatCellValue(evaluateCell(selectedRef, activeSheet.cells), activeCell.format)}
            </span>
          </div>
        )}
      </div>

      {/* Spreadsheet Grid */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
              <th className="w-10 py-2 px-2 border-r border-slate-200 dark:border-slate-800 text-slate-400 font-mono font-medium">
                #
              </th>
              {Array.from({ length: numCols }, (_, c) => (
                <th
                  key={c}
                  className={`${c === 0 ? 'min-w-[184px]' : 'min-w-[112px]'} py-2 px-2 border-r border-slate-200 dark:border-slate-800 font-mono font-semibold text-slate-600 dark:text-slate-300 text-center`}
                >
                  {colIndexToLetter(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: numRows }, (_, rIdx) => {
              const r = rIdx + 1;
              return (
                <tr key={r} className="border-b border-slate-100 dark:border-slate-800/80">
                  <td className="py-1.5 px-2 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-center font-mono text-slate-400 tabular-nums">
                    {r}
                  </td>
                  {Array.from({ length: numCols }, (_, cIdx) => {
                    const ref = `${colIndexToLetter(cIdx)}${r}`;
                    const cell = activeSheet.cells[ref];
                    const isSelected = selectedRef === ref;
                    const evaluated = evaluateCell(ref, activeSheet.cells);
                    const display = formatCellValue(evaluated, cell?.format);
                    const isErr = typeof evaluated === 'string' && evaluated.startsWith('#');
                    const alignClass =
                      cell?.align === 'right'
                        ? 'text-right'
                        : cell?.align === 'center'
                          ? 'text-center'
                          : 'text-left';

                    return (
                      <td
                        key={ref}
                        onClick={() => setSelectedRef(ref)}
                        className={`p-0 border-r border-slate-100 dark:border-slate-800/80 ${
                          isSelected ? 'ring-2 ring-inset ring-blue-500 bg-blue-50/30 dark:bg-blue-950/20' : ''
                        }`}
                      >
                        <input
                          aria-label={`Cell ${ref}`}
                          type="text"
                          value={isSelected ? (cell?.raw ?? '') : display}
                          onFocus={() => setSelectedRef(ref)}
                          onChange={(e) => updateCell(ref, { raw: e.target.value })}
                          className={`w-full px-2.5 py-1.5 bg-transparent focus:outline-none tabular-nums ${alignClass} ${
                            cell?.bold ? 'font-semibold' : 'font-normal'
                          } ${cell?.italic ? 'italic' : ''} ${
                            isErr
                              ? 'text-red-600 dark:text-red-400 font-mono'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Live Bar Chart Preview + Sheet Tabs */}
      {showChart && chartData.length > 0 && (
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Live Sheet Summary Chart
          </h3>
          <div className="space-y-2.5">
            {chartData.map((bar) => (
              <div key={bar.label} className="grid grid-cols-12 items-center gap-3 text-xs">
                <span className="col-span-4 sm:col-span-3 truncate text-slate-600 dark:text-slate-300">
                  {bar.label}
                </span>
                <div className="col-span-6 sm:col-span-7 h-5 bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded transition-all duration-300"
                    style={{ width: `${Math.max(4, (bar.value / maxChartVal) * 100)}%` }}
                  />
                </div>
                <span className="col-span-2 text-right font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
                  {bar.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sheet Tabs Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {sheets.map((sh) => (
          <button
            key={sh.id}
            type="button"
            onClick={() => setActiveSheetId(sh.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              sh.id === activeSheet.id
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {sh.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            const ns: SheetTab = {
              id: `sheet-${Date.now()}`,
              name: `Sheet ${sheets.length + 1}`,
              cells: { A1: { raw: 'Label', bold: true }, B1: { raw: 'Value', bold: true } },
            };
            setSheets((prev) => [...prev, ns]);
            setActiveSheetId(ns.id);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Sheet
        </button>
      </div>
    </div>
  );
};
