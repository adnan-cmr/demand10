'use client';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function ExpandableTagList({ items, initialCount = 5, variant = 'gray' }) {
  const [expanded, setExpanded] = useState(false);
  const safeItems = (Array.isArray(items) ? items : [])
    .map((i) => (typeof i === 'string' ? i : i?.name || i?.label || i?.title))
    .filter(Boolean);

  if (safeItems.length === 0) return null;

  const visible = expanded ? safeItems : safeItems.slice(0, initialCount);
  const hiddenCount = safeItems.length - initialCount;
  const pillClass = variant === 'red' ? 'bg-red-50 text-[#E11D2E]' : 'bg-gray-100 text-gray-700';

  return (
    <div>
      <ul className="flex flex-wrap gap-2">
        {visible.map((item, idx) => (
          <li key={idx} className={`inline-flex items-center text-xs font-medium px-3 py-1.5 rounded-full ${pillClass}`}>
            {item}
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F1B3D] hover:text-[#E11D2E] transition-colors"
        >
          {expanded ? (<>View less <ChevronUp className="h-3.5 w-3.5" /></>) : (<>View all {safeItems.length} <ChevronDown className="h-3.5 w-3.5" /></>)}
        </button>
      )}
    </div>
  );
}