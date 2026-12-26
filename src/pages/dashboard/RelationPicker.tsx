import React, { useMemo, useState } from 'react';
import { Link2, Search, X, Check } from 'lucide-react';

export interface RelationOption {
  value: string;
  label: string;
  subtitle?: string;
}

interface RelationPickerProps {
  label: string;
  options: RelationOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}

export default function RelationPicker({
  label,
  options,
  selected,
  onChange,
  placeholder = 'ابحث للربط الداخلي...',
}: RelationPickerProps) {
  const [query, setQuery] = useState('');
  const safeSelected = Array.isArray(selected) ? selected : [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.subtitle || '').toLowerCase().includes(q)
    );
  }, [options, query]);

  const toggle = (value: string) => {
    if (safeSelected.includes(value)) {
      onChange(safeSelected.filter((v) => v !== value));
    } else {
      onChange([...safeSelected, value]);
    }
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-sky-200/80 bg-sky-50/30 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
          <Link2 className="w-4 h-4 text-[#0284C7]" />
          <span>{label}</span>
          <span className="text-[11px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
            {safeSelected.length} مربوط
          </span>
        </label>
      </div>

      {/* Selected chips */}
      {safeSelected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {safeSelected.map((val) => {
            const found = options.find((o) => o.value === val);
            return (
              <span
                key={val}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0284C7] text-white text-xs font-semibold"
              >
                <span>{found?.label || val}</span>
                <button
                  type="button"
                  onClick={() => toggle(val)}
                  className="hover:text-amber-200 cursor-pointer"
                  aria-label={`إزالة ${found?.label || val}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="input text-xs py-1.5 pr-8 bg-white"
        />
        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* Toggleable list */}
      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pt-1">
        {filtered.map((opt) => {
          const active = safeSelected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-100 border-[#0284C7] text-[#0369A1]'
                  : 'bg-white border-gray-200 text-slate-700 hover:border-sky-300'
              }`}
            >
              {active && <Check className="w-3 h-3" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-xs text-slate-500 py-1">لا توجد عناصر مطابقة للبحث.</p>
        )}
      </div>
    </div>
  );
}
