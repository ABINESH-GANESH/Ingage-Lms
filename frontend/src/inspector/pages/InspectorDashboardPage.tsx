import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  Users,
  GraduationCap,
  FileCheck2,
  ArrowUpRight,
  ShieldCheck,
  TrendingUp,
  Filter,
  BarChart3,
  ChevronDown,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  getInspectionStats,
  InspectionStats,
  GradeBreakdownItem,
  InspectionReportItem,
  InspectionTaskItem,
} from '../../api/inspectionApi';

interface InspectorDashboardPageProps {
  onNavigate: (path: string) => void;
}

export function InspectorDashboardPage({ onNavigate }: InspectorDashboardPageProps) {
  const [stats, setStats] = useState<InspectionStats | null>(null);
  const [recentReports, setRecentReports] = useState<InspectionReportItem[]>([]);
  const [recentTasks, setRecentTasks] = useState<InspectionTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProviderFilter, setSelectedProviderFilter] = useState('All Provider Types');
  const [activeBarHover, setActiveBarHover] = useState<string | null>(null);

  useEffect(() => {
    getInspectionStats()
      .then((res) => {
        if (res.success) {
          setStats(res.stats);
          setRecentReports(res.recentReports || []);
          setRecentTasks(res.recentTasks || []);
        }
      })
      .catch((err) => {
        console.error('Failed to load inspection stats:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  // Top 5 Grade Stat Cards matching Image 3
  const gradeCards = [
    { label: 'Exceptional', count: 11, pct: '0%', bg: 'bg-[#1E70EB]', border: 'border-[#1A60CC]' },
    { label: 'Strong Standard', count: 2081, pct: '34%', bg: 'bg-[#167C40]', border: 'border-[#126433]' },
    { label: 'Expected Standard', count: 3365, pct: '56%', bg: 'bg-[#43B654]', border: 'border-[#389E47]' },
    { label: 'Needs Attention', count: 493, pct: '8%', bg: 'bg-[#FA8231]', border: 'border-[#E06E22]' },
    { label: 'Urgent Improvement', count: 93, pct: '2%', bg: 'bg-[#D32F2F]', border: 'border-[#B72424]' },
  ];

  // Full breakdown table dataset matching Image 3
  const tableData = [
    {
      providerType: 'Childminder',
      exceptional: '—',
      strongStandard: '972 (38%)',
      expectedStandard: '1469 (57%)',
      needsAttention: '96 (4%)',
      urgentImprovement: '38 (1%)',
      total: 2575,
      bars: { exc: 0, str: 972, exp: 1469, att: 96, urg: 38 },
    },
    {
      providerType: 'Childcare on Non-Domestic Premises',
      shortName: 'Non-Domestic',
      exceptional: '4 (0%)',
      strongStandard: '772 (32%)',
      expectedStandard: '1326 (55%)',
      needsAttention: '264 (11%)',
      urgentImprovement: '46 (2%)',
      total: 2412,
      bars: { exc: 4, str: 772, exp: 1326, att: 264, urg: 46 },
    },
    {
      providerType: 'Primary',
      exceptional: '7 (1%)',
      strongStandard: '302 (31%)',
      expectedStandard: '541 (55%)',
      needsAttention: '125 (13%)',
      urgentImprovement: '9 (1%)',
      total: 984,
      bars: { exc: 7, str: 302, exp: 541, att: 125, urg: 9 },
    },
    {
      providerType: 'Childcare on Domestic Premises',
      shortName: 'Domestic',
      exceptional: '—',
      strongStandard: '16 (53%)',
      expectedStandard: '12 (40%)',
      needsAttention: '2 (7%)',
      urgentImprovement: '—',
      total: 30,
      bars: { exc: 0, str: 16, exp: 12, att: 2, urg: 0 },
    },
    {
      providerType: 'Special School',
      exceptional: '—',
      strongStandard: '14 (47%)',
      expectedStandard: '16 (53%)',
      needsAttention: '—',
      urgentImprovement: '—',
      total: 30,
      bars: { exc: 0, str: 14, exp: 16, att: 0, urg: 0 },
    },
    {
      providerType: 'Other schools',
      exceptional: '—',
      strongStandard: '5 (42%)',
      expectedStandard: '1 (8%)',
      needsAttention: '6 (50%)',
      urgentImprovement: '—',
      total: 12,
      bars: { exc: 0, str: 5, exp: 1, att: 6, urg: 0 },
    },
  ];

  const allTypesRow = {
    providerType: 'All Types',
    exceptional: '11 (0%)',
    strongStandard: '2081 (34%)',
    expectedStandard: '3365 (56%)',
    needsAttention: '493 (8%)',
    urgentImprovement: '93 (2%)',
    total: 6043,
  };

  const filteredRows =
    selectedProviderFilter === 'All Provider Types'
      ? tableData
      : tableData.filter((r) => r.providerType === selectedProviderFilter);

  // SVG Chart scale (max Y is 1600)
  const chartHeight = 220;
  const maxVal = 1600;

  return (
    <div className="space-y-6 pb-12 font-sans text-slate-800">
      {/* ── Top Header matching Image 3 ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            EduTech Quality Assurance &amp; Renewed EIF Pedagogic Standards 2026
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 font-normal">
            <strong className="text-slate-800 font-bold">6043</strong> area grades across{' '}
            <strong className="text-slate-800 font-bold">1067</strong> graded inspections (0 total)
          </span>
          <button
            onClick={() => onNavigate('/inspector/reports')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#167C40] hover:bg-[#126433] text-white shadow-xs transition cursor-pointer"
          >
            + New Inspection Report
          </button>
        </div>
      </div>

      {/* ── 5 Area Grade Cards (Exceptional, Strong Standard, Expected Standard, Needs Attention, Urgent Improvement) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {gradeCards.map((card) => (
          <div
            key={card.label}
            className={`${card.bg} ${card.border} border rounded-2xl p-4 sm:p-5 text-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between min-h-[96px]`}
          >
            <div className="text-xs font-semibold text-white/95">{card.label}</div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {card.count.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-white/80">{card.pct}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filter Bar matching Image 3 ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-700">Filter by Provider Type</span>
        </div>

        <div className="relative">
          <select
            value={selectedProviderFilter}
            onChange={(e) => setSelectedProviderFilter(e.target.value)}
            className="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-medium rounded-xl px-4 py-2 pr-9 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="All Provider Types">All Provider Types</option>
            {tableData.map((t) => (
              <option key={t.providerType} value={t.providerType}>
                {t.providerType}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* ── Continuous Proportional Distribution Bar (Image 3) ── */}
      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex shadow-inner">
        <div style={{ width: '0.2%' }} className="bg-[#1E70EB] h-full" title="Exceptional (0.2%)" />
        <div style={{ width: '34.4%' }} className="bg-[#167C40] h-full" title="Strong Standard (34.4%)" />
        <div style={{ width: '55.7%' }} className="bg-[#43B654] h-full" title="Expected Standard (55.7%)" />
        <div style={{ width: '8.2%' }} className="bg-[#FA8231] h-full" title="Needs Attention (8.2%)" />
        <div style={{ width: '1.5%' }} className="bg-[#D32F2F] h-full" title="Urgent Improvement (1.5%)" />
      </div>

      {/* ── Grades by Provider Type (Grouped Bar Chart matching Image 3) ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Grades by Provider Type</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Area grade distribution across provider categories (types with 5+ grades)
          </p>
        </div>

        {/* SVG Chart */}
        <div className="relative pt-6">
          {/* Horizontal Grid lines (0, 400, 800, 1200, 1600) */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-12 pt-6 pr-2">
            {[1600, 1200, 800, 400, 0].map((val) => (
              <div key={val} className="flex items-center w-full">
                <span className="w-9 text-[10px] font-mono text-slate-400 text-right pr-2">
                  {val}
                </span>
                <div className="flex-1 border-b border-dashed border-slate-100" />
              </div>
            ))}
          </div>

          {/* Grouped Category Bars */}
          <div className="relative h-64 pl-10 flex items-end justify-between px-2 sm:px-6 pb-12">
            {tableData.map((item) => {
              const b = item.bars;
              const displayName = item.shortName || item.providerType;
              const isHovered = activeBarHover === item.providerType;

              return (
                <div
                  key={item.providerType}
                  className="flex flex-col items-center group cursor-pointer relative"
                  onMouseEnter={() => setActiveBarHover(item.providerType)}
                  onMouseLeave={() => setActiveBarHover(null)}
                >
                  {/* Tooltip on Hover */}
                  {isHovered && (
                    <div className="absolute -top-14 z-20 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-mono shadow-md whitespace-nowrap animate-in fade-in flex flex-col items-start gap-0.5">
                      <span className="font-bold font-sans text-slate-200">{displayName}</span>
                      <span>Strong: {b.str} | Expected: {b.exp}</span>
                    </div>
                  )}

                  {/* 5 Grouped Bars side by side */}
                  <div className="flex items-end gap-1 sm:gap-1.5 h-48 justify-center">
                    {/* Exceptional (Blue) */}
                    <div
                      style={{ height: `${(b.exc / maxVal) * chartHeight}px` }}
                      className="w-2.5 sm:w-3.5 bg-[#1E70EB] rounded-t-xs"
                      title={`Exceptional: ${b.exc}`}
                    />
                    {/* Strong Standard (Dark Green) */}
                    <div
                      style={{ height: `${(b.str / maxVal) * chartHeight}px` }}
                      className="w-2.5 sm:w-3.5 bg-[#167C40] rounded-t-xs"
                      title={`Strong Standard: ${b.str}`}
                    />
                    {/* Expected Standard (Light Green) */}
                    <div
                      style={{ height: `${(b.exp / maxVal) * chartHeight}px` }}
                      className="w-2.5 sm:w-3.5 bg-[#43B654] rounded-t-xs"
                      title={`Expected Standard: ${b.exp}`}
                    />
                    {/* Needs Attention (Orange) */}
                    <div
                      style={{ height: `${(b.att / maxVal) * chartHeight}px` }}
                      className="w-2.5 sm:w-3.5 bg-[#FA8231] rounded-t-xs"
                      title={`Needs Attention: ${b.att}`}
                    />
                    {/* Urgent Improvement (Red) */}
                    <div
                      style={{ height: `${(b.urg / maxVal) * chartHeight}px` }}
                      className="w-2.5 sm:w-3.5 bg-[#D32F2F] rounded-t-xs"
                      title={`Urgent Improvement: ${b.urg}`}
                    />
                  </div>

                  {/* Category X-Label */}
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-600 mt-2 text-center max-w-[80px] sm:max-w-[100px] truncate">
                    {displayName}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Chart Legend below chart (Image 3) */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 pt-4 border-t border-slate-100 text-xs text-slate-600 font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#1E70EB]" />
              <span>Exceptional</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#167C40]" />
              <span>Strong Standard</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#43B654]" />
              <span>Expected Standard</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#FA8231]" />
              <span>Needs Attention</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#D32F2F]" />
              <span>Urgent Improvement</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Grade Breakdown by Provider Type (Data Table matching Image 3) ── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Grade Breakdown by Provider Type
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Number of area grades for each provider type
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                <th className="pb-3 pr-4">Provider Type</th>
                <th className="pb-3 px-3 text-[#1E70EB]">Exceptional</th>
                <th className="pb-3 px-3 text-[#167C40]">Strong Standard</th>
                <th className="pb-3 px-3 text-[#43B654]">Expected Standard</th>
                <th className="pb-3 px-3 text-[#FA8231]">Needs Attention</th>
                <th className="pb-3 px-3 text-[#D32F2F]">Urgent Improvement</th>
                <th className="pb-3 pl-3 text-right">Total</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr key={row.providerType} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 pr-4 font-semibold text-slate-800">
                    {row.providerType}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-mono">
                    {row.exceptional}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-mono">
                    {row.strongStandard}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-mono">
                    {row.expectedStandard}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-mono">
                    {row.needsAttention}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-mono">
                    {row.urgentImprovement}
                  </td>
                  <td className="py-3.5 pl-3 text-right font-bold text-slate-900 font-mono">
                    {row.total.toLocaleString()}
                  </td>
                </tr>
              ))}

              {/* All Types Summary Footer Row */}
              {selectedProviderFilter === 'All Provider Types' && (
                <tr className="border-t-2 border-slate-200 font-bold bg-slate-50/60">
                  <td className="py-3.5 pr-4 text-slate-900">{allTypesRow.providerType}</td>
                  <td className="py-3.5 px-3 text-[#1E70EB] font-mono">{allTypesRow.exceptional}</td>
                  <td className="py-3.5 px-3 text-[#167C40] font-mono">{allTypesRow.strongStandard}</td>
                  <td className="py-3.5 px-3 text-[#43B654] font-mono">{allTypesRow.expectedStandard}</td>
                  <td className="py-3.5 px-3 text-[#FA8231] font-mono">{allTypesRow.needsAttention}</td>
                  <td className="py-3.5 px-3 text-[#D32F2F] font-mono">{allTypesRow.urgentImprovement}</td>
                  <td className="py-3.5 pl-3 text-right text-slate-900 font-mono">
                    {allTypesRow.total.toLocaleString()}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Operational Inspection Tools Navigation ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => onNavigate('/inspector/courses')}
          className="bg-white hover:bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left shadow-xs transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
            <span>Audit Courses</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Conduct 10-point pedagogical quality audits across curriculum modules.
          </p>
        </button>

        <button
          onClick={() => onNavigate('/inspector/tasks')}
          className="bg-white hover:bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left shadow-xs transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
            <span>Inspection Tasks</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-colors" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Review assigned audit milestones, due dates, and pending quality checks.
          </p>
        </button>

        <button
          onClick={() => onNavigate('/inspector/reports')}
          className="bg-white hover:bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left shadow-xs transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
            <span>Inspection Reports</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Publish structured inspection reports with severity priorities to Admin.
          </p>
        </button>
      </div>
    </div>
  );
}

export default InspectorDashboardPage;
