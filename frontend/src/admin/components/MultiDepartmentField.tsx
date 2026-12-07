import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import { FLOW_DEPARTMENTS } from '../../data/domainFlowConfig';
import { fetchAllAvailableDepartments } from '../../api/domainFlowApi';

export interface MultiDepartmentFieldProps {
  value: string[];
  onChange: (next: string[]) => void;
  className?: string;
}

/**
 * Multi-department selector with domain-flow presets and custom "+ Add" support.
 * An empty array represents "All Departments (Auto-Match)".
 */
export const MultiDepartmentField: React.FC<MultiDepartmentFieldProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [availableOptions, setAvailableOptions] = useState<
    Array<{ id: string; code: string; name: string }>
  >(() => FLOW_DEPARTMENTS.map((d) => ({ id: d.id, code: d.code, name: d.name })));

  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customInput, setCustomInput] = useState('');

  useEffect(() => {
    let active = true;
    fetchAllAvailableDepartments()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setAvailableOptions(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const unselectedOptions = useMemo(() => {
    const selectedSet = new Set(value.map((v) => v.trim().toLowerCase()));
    return availableOptions.filter((opt) => !selectedSet.has(opt.id.trim().toLowerCase()));
  }, [availableOptions, value]);

  const addDepartment = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed || trimmed.toLowerCase() === 'all') return;
    const exists = value.some((v) => v.trim().toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      onChange([...value, trimmed]);
    }
  };

  const removeDepartment = (target: string) => {
    onChange(value.filter((v) => v.toLowerCase() !== target.toLowerCase()));
  };

  const handleSelectChange = (selected: string) => {
    if (!selected) return;
    if (selected === '__custom__') {
      setIsAddingCustom(true);
      return;
    }
    addDepartment(selected);
  };

  const handleConfirmCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    addDepartment(trimmed);
    setAvailableOptions((prev) => {
      if (prev.some((o) => o.id.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [...prev, { id: trimmed, code: trimmed, name: trimmed }];
    });
    setCustomInput('');
    setIsAddingCustom(false);
  };

  const getOptionLabel = (deptId: string) => {
    const matched = availableOptions.find(
      (o) => o.id.toLowerCase() === deptId.toLowerCase() || o.code.toLowerCase() === deptId.toLowerCase()
    );
    if (!matched || matched.code.toLowerCase() === matched.name.toLowerCase()) return deptId;
    return `${matched.code} — ${matched.name}`;
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label className="block text-xs font-semibold text-slate-700">
          Departments <span className="text-slate-400 font-normal">(Optional — Multiple allowed)</span>
        </label>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Auto-Match All</span>
          </button>
        )}
      </div>

      {/* Selected Departments Chips */}
      <div className="min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center gap-1.5 mb-2">
        {value.length === 0 ? (
          <span className="text-xs font-medium text-slate-500">
            All Departments (Auto-Match)
          </span>
        ) : (
          value.map((dept) => (
            <span
              key={dept}
              title={getOptionLabel(dept)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-50 border border-green-200 text-green-800 text-xs font-semibold"
            >
              <span>{dept}</span>
              <button
                type="button"
                onClick={() => removeDepartment(dept)}
                className="text-green-600 hover:text-rose-600 transition cursor-pointer"
                aria-label={`Remove ${dept}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))
        )}
      </div>

      {/* Selector + Add Custom Department Bar */}
      {isAddingCustom ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirmCustom();
              } else if (e.key === 'Escape') {
                setIsAddingCustom(false);
                setCustomInput('');
              }
            }}
            placeholder="Type department code or name (e.g. Cyber Security)..."
            autoFocus
            className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
          />
          <button
            type="button"
            onClick={handleConfirmCustom}
            disabled={!customInput.trim()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAddingCustom(false);
              setCustomInput('');
            }}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <select
            value=""
            onChange={(e) => handleSelectChange(e.target.value)}
            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition cursor-pointer"
          >
            <option value="">
              {value.length === 0
                ? 'Select department(s) to assign...'
                : 'Add another department...'}
            </option>
            {unselectedOptions.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.code !== dept.name ? `${dept.code} — ${dept.name}` : dept.name}
              </option>
            ))}
            <option value="__custom__">+ Add Custom Department...</option>
          </select>
          <button
            type="button"
            onClick={() => setIsAddingCustom(true)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-green-200 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-bold transition cursor-pointer shrink-0"
            title="Add a custom department"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      )}
    </div>
  );
};
