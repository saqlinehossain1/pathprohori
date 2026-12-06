import React from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';

export const IncidentFilterBar = ({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
}) => {
  const filterTabs = [
    { key: 'All', label: 'All' },
    { key: 'My Reports', label: 'Mine' },
    { key: '5km Radius', label: '5km' },
    { key: '20km Radius', label: '20km' },
    { key: 'Verified', label: 'Verified' },
    { key: 'High Alert', label: 'High Alert' },
  ];

  return (
    <div className="bento-container p-3 shadow-xs border border-white/90 space-y-2.5">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search threats, areas, roadblocks..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/90 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/15 focus:border-slate-400 transition-colors placeholder:text-slate-400 font-medium"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none touch-pan-x">
        <span
          title="Filter threats"
          className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </span>
        {filterTabs.map((tab) => {
          const isSelected = activeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              title={`Filter: ${tab.key}`}
              onClick={() => onFilterChange(tab.key)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                isSelected
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white/90 text-slate-700 border border-slate-200/80 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default IncidentFilterBar;
