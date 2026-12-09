'use client';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * A collapsible block. Renders its heading and a chevron toggle.
 * If `defaultOpen`, starts expanded.
 */
export default function CollapsibleSection({ title, count, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-100 last:border-0 pb-3 last:pb-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-2 text-left group"
      >
        <span className="text-sm font-medium text-gray-700 group-hover:text-[#E11D2E] transition-colors">
          {title}
          {typeof count === 'number' && count > 0 && (
            <span className="ml-1.5 text-xs text-gray-400 font-normal">({count})</span>
          )}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </button>
      {open && <div className="pt-1 pb-2">{children}</div>}
    </div>
  );
}