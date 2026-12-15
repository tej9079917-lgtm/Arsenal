import React, { useState } from 'react';
import { FileText, Sheet, Presentation } from 'lucide-react';
import { MiniWord } from './office/MiniWord';
import { MiniExcel } from './office/MiniExcel';
import { MiniPpt } from './office/MiniPpt';

type OfficeApp = 'word' | 'excel' | 'ppt';

export const OfficeModule: React.FC = () => {
  const [subApp, setSubApp] = useState<OfficeApp>('word');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Offline Document, Spreadsheet & Slide Suite · Auto-Saved Locally
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Arsenal Office Mini
          </h1>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-900 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'word', label: 'Word', icon: FileText },
              { id: 'excel', label: 'Excel', icon: Sheet },
              { id: 'ppt', label: 'PowerPoint', icon: Presentation },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubApp(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  subApp === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {subApp === 'word' && <MiniWord />}
      {subApp === 'excel' && <MiniExcel />}
      {subApp === 'ppt' && <MiniPpt />}
    </div>
  );
};
