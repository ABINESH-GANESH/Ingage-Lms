import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Code,
  Cpu,
  CreditCard,
  Database,
  Edit2,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { getCareers, CareerDto } from '../api/careerApi';
import {
  deleteAdminCareer,
  getAdminCareers,
  getAdminCourses,
  toggleCareerPublish,
  updateAdminCareer,
  uploadMediaFile,
} from '../api/adminApi';
import { getAccessibleImageUrl } from '../api/authApi';
import {
  DEFAULT_DOMAIN_FLOW_CONFIG,
  DomainFlowConfigData,
  buildDomainGroups,
  getDomainFlowConfig,
  getLocalDomainFlowConfig,
  saveDomainFlowConfig,
  subscribeDomainFlowUpdated,
} from '../api/domainFlowApi';
import { JobRoleCourseCard, CourseCardData } from '../components/JobRoleCourseCard';
import { EditCareerModal } from '../admin/components/EditCareerModal';
import { Breadcrumb } from '../components/Breadcrumb';
import { UserProfile } from '../types';
import {
  DepartmentOption,
  FlowStep,
  StageOption,
  isValidCareerItem,
  matchesDepartment,
  matchesDomain,
  matchesStage,
} from '../data/domainFlowConfig';

type AdminFlowStep = FlowStep | 'detailsPayment';

/**
 * Renders a domain thumbnail covering the full card thumbnail frame.
 */
function DomainThumbnailImage({
  src,
  alt,
  hoverZoom = false,
  onError,
}: {
  src: string;
  alt: string;
  hoverZoom?: boolean;
  onError?: () => void;
}) {
  return (
    <img
      src={src}
      alt={alt}
      onError={onError}
      className={`w-full h-full object-cover object-center ${
        hoverZoom ? 'transition-transform duration-300 group-hover:scale-105' : ''
      }`}
    />
  );
}

/**
 * Shared Edit & Delete action pills for Admin domain cards.
 */
function DomainCardAdminActions({
  overlay = false,
  onEdit,
  onDelete,
}: {
  overlay?: boolean;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const editClass = overlay
    ? 'p-1.5 rounded-lg bg-white/95 hover:bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs transition cursor-pointer'
    : 'p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition cursor-pointer';
  const deleteClass = overlay
    ? 'p-1.5 rounded-lg bg-white/95 hover:bg-rose-50 text-rose-600 border border-rose-200 shadow-xs transition cursor-pointer'
    : 'p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={onEdit}
        className={editClass}
        title="Edit Domain (Admin Only)"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className={deleteClass}
        title="Delete Domain (Admin Only)"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </>
  );
}

interface DomainCourseFlowPageProps {
  onNavigate: (path: string, param?: string) => void;
  currentUser?: UserProfile | null;
  isAdminMode?: boolean;
  onShowToast?: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

function getDomainIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes('ai') || n.includes('artificial') || n.includes('machine')) {
    return <Cpu className="w-5 h-5" />;
  }
  if (n.includes('data')) {
    return <Database className="w-5 h-5" />;
  }
  if (n.includes('cloud') || n.includes('network')) {
    return <Cloud className="w-5 h-5" />;
  }
  if (n.includes('cyber') || n.includes('security')) {
    return <Shield className="w-5 h-5" />;
  }
  if (n.includes('design') || n.includes('creative') || n.includes('ui')) {
    return <Palette className="w-5 h-5" />;
  }
  if (n.includes('c ') || n.includes('software') || n.includes('full stack') || n.includes('program')) {
    return <Code className="w-5 h-5" />;
  }
  return <Layers className="w-5 h-5" />;
}

function getInitialFlowFromUrl(isAdminMode: boolean): {
  step: AdminFlowStep;
  domain: string;
  stage: string;
  department: string;
} {
  if (typeof window === 'undefined') {
    return { step: 'domain', domain: 'All', stage: 'All', department: 'All' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawStep = (params.get('step') || '').toLowerCase();
  const domain = params.get('domain') || 'All';
  const stage = params.get('stage') || 'All';
  const department = params.get('department') || 'All';

  let step: AdminFlowStep = 'domain';
  if (
    rawStep === 'stage' ||
    rawStep === 'courses' ||
    rawStep === 'domain' ||
    (isAdminMode && rawStep === 'detailspayment')
  ) {
    step = rawStep === 'detailspayment' ? 'detailsPayment' : (rawStep as FlowStep);
  } else if (rawStep === 'department' || department !== 'All' || stage !== 'All') {
    step = 'courses';
  } else if (domain !== 'All') {
    step = 'stage';
  }

  return { step, domain, stage, department: 'All' };
}

const STAGE_VISUAL_THEME: Record<
  'Beginner' | 'Intermediate' | 'Advanced',
  {
    cardBg: string;
    cardBorder: string;
    badgeBg: string;
    badgeText: string;
    titleColor: string;
    checkColor: string;
    dividerColor: string;
    ctaColor: string;
  }
> = {
  Beginner: {
    cardBg: 'bg-gradient-to-br from-[#ECF8F0] via-[#F5FCF7] to-white',
    cardBorder: 'border-[#BCE4CB] hover:border-[#3AA76D]',
    badgeBg: 'bg-[#D6F3E0]',
    badgeText: 'text-[#18794A]',
    titleColor: 'text-[#19613E] group-hover:text-[#145334]',
    checkColor: 'text-[#288456]',
    dividerColor: 'border-emerald-200/70',
    ctaColor: 'text-[#18794A]',
  },
  Intermediate: {
    cardBg: 'bg-gradient-to-br from-[#EFF5FC] via-[#F7FAFE] to-white',
    cardBorder: 'border-[#CEDCEF] hover:border-[#3B76C4]',
    badgeBg: 'bg-[#DBEAFE]',
    badgeText: 'text-[#1E4E8C]',
    titleColor: 'text-[#172B4D] group-hover:text-[#1E4E8C]',
    checkColor: 'text-[#2D5E94]',
    dividerColor: 'border-slate-200/85',
    ctaColor: 'text-[#1E3A6D]',
  },
  Advanced: {
    cardBg: 'bg-gradient-to-br from-[#F7EEFE] via-[#FAF6FF] to-white',
    cardBorder: 'border-[#DFCAF7] hover:border-[#8B5CF6]',
    badgeBg: 'bg-[#EDE0FC]',
    badgeText: 'text-[#6D28D9]',
    titleColor: 'text-[#3B1E66] group-hover:text-[#5B21B6]',
    checkColor: 'text-[#6D3AA8]',
    dividerColor: 'border-purple-200/75',
    ctaColor: 'text-[#5B21B6]',
  },
};

function StageIllustration({ stageId }: { stageId: 'Beginner' | 'Intermediate' | 'Advanced' }) {
  if (stageId === 'Beginner') {
    return (
      <img
        src="/assets/stage-beginner-phone.png"
        alt="Stage 1 Beginner"
        className="w-24 sm:w-28 h-20 sm:h-24 object-contain shrink-0 select-none pointer-events-none drop-shadow-xs"
      />
    );
  }

  if (stageId === 'Intermediate') {
    // Connected wireless keypad phone with signal arcs, globe, mail, and call badges
    return (
      <svg viewBox="0 0 120 92" className="w-28 h-20 shrink-0 select-none" aria-hidden="true">
        {/* Top-right signal arcs */}
        <path d="M84 14 A14 14 0 0 1 98 28" fill="none" stroke="#2C5282" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M84 8 A20 20 0 0 1 104 28" fill="none" stroke="#3182CE" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        {/* Left wireless Wi-Fi bubble */}
        <circle cx="24" cy="36" r="10" fill="#FFFFFF" stroke="#2C5282" strokeWidth="1.8" />
        <path d="M19.5 35.5a6.5 6.5 0 0 1 9 0M21.5 38a3.8 3.8 0 0 1 5 0" fill="none" stroke="#2C5282" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="24" cy="40.5" r="1" fill="#2C5282" />
        {/* Left handset call icon */}
        <circle cx="22" cy="66" r="10" fill="#EBF4FF" stroke="#2C5282" strokeWidth="1.8" />
        <path d="M18.5 62.5c0 4.2 3.3 7.5 7.5 7.5l1.3-1.8-2.2-1.8-1.1.8c-1.1-.6-2-1.5-2.6-2.6l.8-1.1-1.8-2.2-1.9 1.2z" fill="#2C5282" />
        {/* Right envelope */}
        <rect x="85" y="34" width="22" height="15" rx="2.5" fill="#EBF4FF" stroke="#2C5282" strokeWidth="1.8" />
        <path d="M86 35.5l10 7 10-7" fill="none" stroke="#2C5282" strokeWidth="1.6" strokeLinecap="round" />
        {/* Right connected globe */}
        <circle cx="96" cy="67" r="10" fill="#FFFFFF" stroke="#2C5282" strokeWidth="1.8" />
        <ellipse cx="96" cy="67" rx="4.5" ry="10" fill="none" stroke="#2C5282" strokeWidth="1.3" />
        <line x1="86.5" y1="67" x2="105.5" y2="67" stroke="#2C5282" strokeWidth="1.3" />
        {/* Center connected mobile phone */}
        <line x1="59" y1="11" x2="59" y2="18" stroke="#2C5282" strokeWidth="3" strokeLinecap="round" />
        <rect x="42" y="18" width="34" height="66" rx="7" fill="#DCE8F7" stroke="#1E3A6D" strokeWidth="2.2" />
        <rect x="46.5" y="24" width="25" height="24" rx="3" fill="#BBD6F2" stroke="#1E3A6D" strokeWidth="1.5" />
        <path d="M54 35a7 7 0 0 1 10 0M56.2 37.8a4 4 0 0 1 5.6 0" fill="none" stroke="#1E3A6D" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="59" cy="41" r="1.2" fill="#1E3A6D" />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2].map((col) => (
            <rect
              key={`i-${row}-${col}`}
              x={47.5 + col * 8}
              y={54 + row * 6.5}
              width="6"
              height="4"
              rx="1"
              fill="#4A6FA5"
            />
          ))
        )}
      </svg>
    );
  }

  // Stage 3: Advanced AI + 5G + Cloud modern smartphone
  return (
    <svg viewBox="0 0 124 92" className="w-28 h-20 shrink-0 select-none" aria-hidden="true">
      {/* Cloud above */}
      <path
        d="M84 26h18a6.5 6.5 0 0 0 .8-12.9A8.5 8.5 0 0 0 86.2 12a6 6 0 0 0-7.2 6.8A6 6 0 0 0 84 26z"
        fill="#EDE9FE"
        stroke="#4C1D95"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M92 22v-6m0 0l-2.5 2.5M92 16l2.5 2.5" fill="none" stroke="#6D28D9" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Connector line cloud -> phone */}
      <path d="M62 24V18h18" fill="none" stroke="#6D28D9" strokeWidth="1.6" strokeDasharray="2.5 2.5" />
      {/* Left 5G signal & label */}
      <path d="M21 53a7 7 0 0 1 10 0M23.5 55.8a3.8 3.8 0 0 1 5 0" fill="none" stroke="#5B21B6" strokeWidth="1.6" strokeLinecap="round" />
      <text x="15" y="70" fill="#4C1D95" fontSize="10.5" fontWeight="800" fontFamily="sans-serif">
        5G
      </text>
      {/* Right AI Chip */}
      <rect x="92" y="54" width="20" height="20" rx="4" fill="#F3E8FF" stroke="#4C1D95" strokeWidth="1.8" />
      <text x="96.5" y="67.5" fill="#4C1D95" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
        AI
      </text>
      <path d="M96 51v3M102 51v3M108 51v3M96 74v3M102 74v3M108 74v3M89 60h3M89 68h3M112 60h3M112 68h3" stroke="#6D28D9" strokeWidth="1.5" strokeLinecap="round" />
      {/* Center modern smartphone */}
      <rect x="42" y="23" width="38" height="63" rx="7" fill="#5B21B6" stroke="#2E1065" strokeWidth="2.2" />
      <rect x="45.5" y="27.5" width="31" height="53" rx="4.5" fill="#FFFFFF" />
      <rect x="55" y="28.5" width="12" height="2.5" rx="1.2" fill="#2E1065" />
      {/* Colorful app tiles grid */}
      {[
        ['#60A5FA', '#34D399', '#FBBF24'],
        ['#A78BFA', '#F472B6', '#38BDF8'],
        ['#FB7185', '#818CF8', '#2DD4BF'],
      ].map((rowColors, r) =>
        rowColors.map((colHex, c) => (
          <rect
            key={`a-${r}-${c}`}
            x={49.5 + c * 8.2}
            y={35.5 + r * 8.5}
            width="6.2"
            height="6.2"
            rx="1.5"
            fill={colHex}
          />
        ))
      )}
      {/* Bottom app dock & message badge */}
      <rect x="49.5" y="64" width="23" height="11" rx="2.5" fill="#EDE9FE" />
      <path d="M55 69.5h12" stroke="#6D28D9" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export const DomainCourseFlowPage: React.FC<DomainCourseFlowPageProps> = ({
  onNavigate,
  currentUser,
  isAdminMode = false,
  onShowToast,
}) => {
  const initial = useMemo(() => getInitialFlowFromUrl(isAdminMode), [isAdminMode]);

  const [currentStep, setCurrentStep] = useState<AdminFlowStep>(initial.step);
  const [selectedDomain, setSelectedDomain] = useState<string>(initial.domain);
  const [selectedStage, setSelectedStage] = useState<string>(initial.stage);
  const [selectedDepartment, setSelectedDepartment] = useState<string>(initial.department);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [flowConfig, setFlowConfig] = useState<DomainFlowConfigData>(() => getLocalDomainFlowConfig());
  const [savingConfig, setSavingConfig] = useState(false);

  const [allCareers, setAllCareers] = useState<CareerDto[]>([]);
  const [adminAllCourses, setAdminAllCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Admin-only Editor Modal States
  const [editingStepHeader, setEditingStepHeader] = useState<
    'domain' | 'stage' | 'department' | 'courses' | 'detailsPayment' | null
  >(null);
  const [stepHeaderDraft, setStepHeaderDraft] = useState({
    label: '',
    heading: '',
    subtitle: '',
    badgeText: '',
    browseAllLabel: '',
  });

  const [editingDomainIdx, setEditingDomainIdx] = useState<number | 'new' | null>(null);
  const [editingDomainOriginalName, setEditingDomainOriginalName] = useState<string | null>(null);
  const [savingDomainModal, setSavingDomainModal] = useState(false);
  const [deleteDomainTarget, setDeleteDomainTarget] = useState<{
    name: string;
    count: number;
    sampleTitles: string[];
  } | null>(null);
  const [deletingDomainLoading, setDeletingDomainLoading] = useState(false);
  const [domainDraft, setDomainDraft] = useState<{
    name: string;
    description: string;
    thumbnail: string;
    thumbnailFit: 'contain' | 'cover';
    active: boolean;
  }>({
    name: '',
    description: '',
    thumbnail: '',
    thumbnailFit: 'cover',
    active: true,
  });
  const [domainThumbMode, setDomainThumbMode] = useState<'url' | 'upload'>('url');
  const [uploadingDomainThumb, setUploadingDomainThumb] = useState(false);
  const [domainThumbError, setDomainThumbError] = useState<string | null>(null);
  const [failedDomainThumbs, setFailedDomainThumbs] = useState<Record<string, boolean>>({});

  const [editingStageIdx, setEditingStageIdx] = useState<number | null>(null);
  const [stageDraft, setStageDraft] = useState<StageOption & { active?: boolean; highlightsText: string }>({
    ...DEFAULT_DOMAIN_FLOW_CONFIG.stages[0],
    highlightsText: '',
  });

  const [editingDeptIdx, setEditingDeptIdx] = useState<number | 'new' | null>(null);
  const [deptDraft, setDeptDraft] = useState<DepartmentOption & { active?: boolean; keywordsText: string }>({
    id: '',
    code: '',
    name: '',
    description: '',
    keywords: [],
    keywordsText: '',
    active: true,
  });

  const [careerModalOpen, setCareerModalOpen] = useState(false);
  const [editingCareerRecord, setEditingCareerRecord] = useState<any>(null);

  const notify = useCallback(
    (msg: string, type: 'success' | 'info' | 'error' = 'info') => {
      if (onShowToast) onShowToast(msg, type);
    },
    [onShowToast]
  );

  // Detect student's saved department from profile if present
  const userProfileDept = useMemo(() => {
    const eduDept =
      Array.isArray((currentUser as any)?.education) && (currentUser as any).education.length > 0
        ? String((currentUser as any).education[0]?.department || '')
        : '';
    return String((currentUser as any)?.department || eduDept || '').trim();
  }, [currentUser]);

  // Load dynamic 5-section configuration & subscribe to updates
  useEffect(() => {
    getDomainFlowConfig().then((cfg) => {
      if (cfg) setFlowConfig(cfg);
    });
    return subscribeDomainFlowUpdated((cfg) => {
      setFlowConfig(cfg);
    });
  }, []);

  const fetchAllCareers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (isAdminMode) {
        const [careersList, coursesList] = await Promise.all([
          getAdminCareers(),
          getAdminCourses().catch(() => []),
        ]);
        const valid = (Array.isArray(careersList) ? careersList : []).filter(isValidCareerItem);
        setAllCareers(valid);
        setAdminAllCourses(Array.isArray(coursesList) ? coursesList : []);
      } else {
        const response = await getCareers({
          size: 100,
          sortBy: 'displayOrder',
          sortDir: 'asc',
        });
        const valid = (response.content || []).filter(isValidCareerItem);
        setAllCareers(valid);
      }
    } catch (err) {
      console.error('Failed to load domains & courses:', err);
      setError('Unable to load learning domains & courses. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isAdminMode]);

  useEffect(() => {
    fetchAllCareers();

    const handleSync = () => fetchAllCareers();
    window.addEventListener('ingage_career_sync', handleSync);
    window.addEventListener('ingage_curriculum_sync', handleSync);
    window.addEventListener('ingage_course_published', handleSync);
    return () => {
      window.removeEventListener('ingage_career_sync', handleSync);
      window.removeEventListener('ingage_curriculum_sync', handleSync);
      window.removeEventListener('ingage_course_published', handleSync);
    };
  }, [fetchAllCareers]);

  const syncUrlParams = useCallback(
    (step: AdminFlowStep, domain: string, stage: string, department: string) => {
      try {
        const basePath = window.location.pathname.split('?')[0] || (isAdminMode ? '/admin/course-flow' : '/courses');
        const params = new URLSearchParams();
        if (step !== 'domain') params.set('step', step);
        if (domain && domain !== 'All') params.set('domain', domain);
        if (stage && stage !== 'All') params.set('stage', stage);
        if (department && department !== 'All') params.set('department', department);
        const qs = params.toString();
        window.history.replaceState({}, '', qs ? `${basePath}?${qs}` : basePath);
      } catch {
        // ignore
      }
    },
    [isAdminMode]
  );

  const goToStep = (
    step: AdminFlowStep,
    nextDomain = selectedDomain,
    nextStage = selectedStage,
    nextDept = selectedDepartment
  ) => {
    setCurrentStep(step);
    setSelectedDomain(nextDomain);
    setSelectedStage(nextStage);
    setSelectedDepartment(nextDept);
    syncUrlParams(step, nextDomain, nextStage, nextDept);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistConfig = async (nextConfig: DomainFlowConfigData, successMsg = 'Flow section updated!') => {
    setFlowConfig(nextConfig);
    if (!isAdminMode) return;
    try {
      setSavingConfig(true);
      await saveDomainFlowConfig(nextConfig);
      notify(successMsg, 'success');
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Saved locally (backend sync pending).', 'info');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleDeleteDomain = async (mode: 'hide_only' | 'delete_with_tracks') => {
    if (!deleteDomainTarget || deletingDomainLoading) return;
    const targetName = deleteDomainTarget.name.trim();
    const targetLower = targetName.toLowerCase();

    setDeletingDomainLoading(true);
    try {
      const nextCustomDomains = (flowConfig.customDomains || []).filter(
        (d) => String(d.name || '').trim().toLowerCase() !== targetLower
      );
      const nextHidden = Array.from(
        new Set([...(flowConfig.hiddenDomains || []), targetName])
      );

      if (mode === 'delete_with_tracks') {
        const matchingCareers = allCareers.filter(
          (c) => String(c.category || 'Technology').trim().toLowerCase() === targetLower
        );
        if (matchingCareers.length > 0) {
          await Promise.all(
            matchingCareers.map((c) =>
              deleteAdminCareer(c.id).catch((err) =>
                console.warn('Failed to delete career in domain:', c.id, err)
              )
            )
          );
          setAllCareers((prev) =>
            prev.filter(
              (c) => String(c.category || 'Technology').trim().toLowerCase() !== targetLower
            )
          );
          try {
            localStorage.setItem('ingage_curriculum_sync', Date.now().toString());
            window.dispatchEvent(new CustomEvent('ingage_career_sync'));
            window.dispatchEvent(new CustomEvent('ingage_curriculum_sync'));
          } catch {}
        }
      }

      if (selectedDomain.trim().toLowerCase() === targetLower) {
        setSelectedDomain('All');
      }

      await persistConfig(
        {
          ...flowConfig,
          customDomains: nextCustomDomains,
          hiddenDomains:
            mode === 'hide_only'
              ? nextHidden
              : (flowConfig.hiddenDomains || []).filter(
                  (h) => String(h || '').trim().toLowerCase() !== targetLower
                ),
        },
        mode === 'delete_with_tracks'
          ? `Domain "${targetName}" and its tracks deleted.`
          : `Domain "${targetName}" removed from domain list.`
      );
      setDeleteDomainTarget(null);
      setEditingDomainIdx(null);
      setEditingDomainOriginalName(null);
    } finally {
      setDeletingDomainLoading(false);
    }
  };

  // Derive live Domains combining real backend careers + Admin custom/edited domains
  const domainGroups = useMemo(
    () => buildDomainGroups(allCareers, flowConfig, isAdminMode),
    [allCareers, flowConfig, isAdminMode]
  );

  const activeStages = useMemo(
    () => (flowConfig.stages || []).filter((s) => isAdminMode || s.active !== false),
    [flowConfig.stages, isAdminMode]
  );

  const activeDepartments = useMemo(
    () => (flowConfig.departments || []).filter((d) => isAdminMode || d.active !== false),
    [flowConfig.departments, isAdminMode]
  );

  // Courses filtered by Domain
  const domainFiltered = useMemo(
    () => allCareers.filter((c) => matchesDomain(c, selectedDomain)),
    [allCareers, selectedDomain]
  );

  // Courses filtered by Domain + Stage
  const stageFiltered = useMemo(
    () => domainFiltered.filter((c) => matchesStage(c, selectedStage)),
    [domainFiltered, selectedStage]
  );

  // Courses filtered by Domain + Stage + Department + Search
  const exactMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stageFiltered.filter((c) => {
      // Match department dynamically using Admin-configured keywords or explicit department
      if (selectedDepartment && selectedDepartment !== 'All') {
        const targetLower = selectedDepartment.toLowerCase();
        const splitSingle = String(c.department || '')
          .split(',')
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean);
        const explicitDepts = Array.from(
          new Set([
            ...splitSingle,
            ...(Array.isArray(c.departments)
              ? c.departments.map((d) => String(d).trim().toLowerCase()).filter(Boolean)
              : []),
          ])
        );
        if (explicitDepts.length > 0) {
          const ok = explicitDepts.includes(targetLower) || explicitDepts.includes('all');
          if (!ok) return false;
        } else {
          const deptCfg = activeDepartments.find(
            (d) => d.id.toLowerCase() === targetLower || d.code.toLowerCase() === targetLower
          );
          if (deptCfg && Array.isArray(deptCfg.keywords) && deptCfg.keywords.length > 0) {
            const hay = `${c.title || ''} ${c.category || ''} ${c.description || ''} ${(c.skills || []).join(' ')}`.toLowerCase();
            if (!deptCfg.keywords.some((kw) => hay.includes(kw.toLowerCase()))) {
              return false;
            }
          } else if (!matchesDepartment(c, selectedDepartment)) {
            return false;
          }
        }
      }
      if (!q) return true;
      const hay = `${c.title} ${c.category} ${c.description} ${(c.skills || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [stageFiltered, selectedDepartment, searchQuery, activeDepartments]);

  const relatedInDomain = useMemo(() => {
    const exactIds = new Set(exactMatches.map((m) => String(m.id)));
    return domainFiltered.filter((c) => !exactIds.has(String(c.id))).slice(0, 3);
  }, [domainFiltered, exactMatches]);

  const handleBrowseAll = () => {
    setSearchQuery('');
    goToStep('courses', 'All', 'All', 'All');
  };

  const handleOpenCourseDetails = (slug: string) => {
    if (isAdminMode) {
      onNavigate(`/roles/${slug}`, slug);
      return;
    }
    try {
      sessionStorage.setItem('ingage_flow_return_url', window.location.pathname + window.location.search);
      sessionStorage.setItem('ingage_payment_retry_url', `/roles/${slug}`);
    } catch {}
    onNavigate(`/roles/${slug}`, slug);
  };

  // Admin handlers for Course cards (Section 4)
  const handleAdminTogglePublish = async (course: CourseCardData) => {
    if (!isAdminMode) return;
    try {
      const nextPub = !(course.published !== false && course.status !== 'UNPUBLISHED' && course.status !== 'DRAFT');
      await toggleCareerPublish(course.id, nextPub);
      notify(nextPub ? `Published "${course.title}"` : `Unpublished "${course.title}"`, 'success');
      fetchAllCareers();
    } catch {
      notify('Could not update publish status.', 'error');
    }
  };

  const handleAdminDeleteCourse = async (course: CourseCardData) => {
    if (!isAdminMode) return;
    if (!window.confirm(`Delete "${course.title}" permanently?`)) return;
    try {
      await deleteAdminCareer(course.id);
      notify(`Deleted "${course.title}"`, 'success');
      fetchAllCareers();
    } catch {
      notify('Could not delete course.', 'error');
    }
  };

  // Admin section header editor helpers
  const openStepHeaderEditor = (key: 'domain' | 'stage' | 'department' | 'courses' | 'detailsPayment') => {
    if (!isAdminMode) return;
    const meta = flowConfig.steps[key];
    setStepHeaderDraft({
      label: meta.label,
      heading: meta.heading,
      subtitle: meta.subtitle,
      badgeText: flowConfig.badgeText,
      browseAllLabel: flowConfig.browseAllLabel,
    });
    setEditingStepHeader(key);
  };

  const handleSaveStepHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStepHeader) return;
    const nextConfig: DomainFlowConfigData = {
      ...flowConfig,
      badgeText: stepHeaderDraft.badgeText.trim() || flowConfig.badgeText,
      browseAllLabel: stepHeaderDraft.browseAllLabel.trim() || flowConfig.browseAllLabel,
      steps: {
        ...flowConfig.steps,
        [editingStepHeader]: {
          ...flowConfig.steps[editingStepHeader],
          label: stepHeaderDraft.label.trim() || flowConfig.steps[editingStepHeader].label,
          heading: stepHeaderDraft.heading.trim() || flowConfig.steps[editingStepHeader].heading,
          subtitle: stepHeaderDraft.subtitle.trim() || flowConfig.steps[editingStepHeader].subtitle,
        },
      },
    };
    setEditingStepHeader(null);
    await persistConfig(nextConfig, 'Section header updated!');
  };

  const stepsMeta: Array<{ key: FlowStep; num: number; label: string; value?: string }> = [
    {
      key: 'domain',
      num: 1,
      label: flowConfig.steps.domain.label,
      value: selectedDomain !== 'All' ? selectedDomain : undefined,
    },
    {
      key: 'stage',
      num: 2,
      label: flowConfig.steps.stage.label,
      value:
        selectedStage !== 'All'
          ? activeStages.find((s) => s.id === selectedStage)?.title || selectedStage
          : undefined,
    },
    { key: 'courses', num: 3, label: flowConfig.steps.courses.label },
  ];

  const activeStepIdx = currentStep === 'detailsPayment' ? 3 : stepsMeta.findIndex((s) => s.key === currentStep);
  const activeStepMeta = flowConfig.steps[currentStep];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172B4D] pb-16">
      {/* ADMIN-ONLY STUDIO BAR (Shown ONLY inside Admin Portal) */}
      {isAdminMode && (
        <div className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[#8DB600] text-slate-950 font-black uppercase tracking-wider text-[10px]">
                Admin Flow Editor
              </span>
              <span className="text-slate-300">
                Exact Student Portal UI preview — click any of the 5 steps below to edit its content for students.
              </span>
            </div>

            <div className="flex items-center gap-2">
              {savingConfig && (
                <span className="inline-flex items-center gap-1 text-xs text-lime-400 font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => openStepHeaderEditor(currentStep)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5 text-lime-400" />
                <span>Edit Current Step Text</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Reset all 5 step labels, stages, and departments to defaults?')) return;
                  await persistConfig(DEFAULT_DOMAIN_FLOW_CONFIG, 'Reset flow configuration to defaults.');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {!isAdminMode && (
        <Breadcrumb
          items={[
            { label: 'Domains & Courses', isActive: currentStep === 'domain', onClick: () => goToStep('domain') },
            ...(selectedDomain !== 'All' && currentStep !== 'domain'
              ? [{ label: selectedDomain, isActive: currentStep === 'stage', onClick: () => goToStep('stage') }]
              : []),
            ...(selectedStage !== 'All' && currentStep === 'courses'
              ? [{ label: selectedStage, isActive: false, onClick: () => goToStep('stage') }]
              : []),
            ...(currentStep === 'courses'
              ? [{ label: 'Course Listing', isActive: true }]
              : []),
          ]}
          onNavigate={onNavigate}
        />
      )}

      {/* Top Guided Flow Header Banner (Admin Portal Only) */}
      {isAdminMode && (
      <section className="bg-gradient-to-br from-[#0F2342] via-[#172B4D] to-[#1E3A6D] text-white pt-8 pb-10 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#B5E61D] mb-2.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{flowConfig.badgeText}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {activeStepMeta.heading}
                </h1>
                {isAdminMode && (
                  <button
                    type="button"
                    onClick={() => openStepHeaderEditor(currentStep)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-lime-300 transition cursor-pointer shrink-0"
                    title="Edit Heading & Subtitle"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                {activeStepMeta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {currentStep !== 'domain' && (
                <button
                  type="button"
                  onClick={() => {
                    if (currentStep === 'stage') goToStep('domain');
                    else if (currentStep === 'courses') goToStep('stage');
                    else if (currentStep === 'detailsPayment') goToStep('courses');
                  }}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleBrowseAll}
                className="px-4 py-2 rounded-xl bg-[#8DB600] hover:bg-[#7A9F00] text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{flowConfig.browseAllLabel}</span>
              </button>
            </div>
          </div>

          {/* Guided Flow Visual Progress Stepper */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stepsMeta.map((st, idx) => {
              const isCurrent = st.key === currentStep;
              const isCompleted = idx < activeStepIdx;
              const isClickable = isAdminMode || idx <= activeStepIdx || st.key === 'courses';
              return (
                <button
                  key={st.key}
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && goToStep(st.key)}
                  className={`text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 relative group ${
                    isCurrent
                      ? 'bg-white text-[#172B4D] border-white shadow-lg cursor-pointer'
                      : isCompleted
                      ? 'bg-emerald-500/20 text-white border-emerald-400/40 hover:bg-emerald-500/30 cursor-pointer'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 cursor-pointer'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                        isCurrent ? 'text-[#8DB600]' : 'text-slate-300'
                      }`}
                    >
                      <span>Step {st.num}</span>
                      {isAdminMode && (
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            openStepHeaderEditor(st.key);
                          }}
                          className="inline-flex items-center px-1.5 py-0.2 rounded bg-indigo-500/20 text-[9px] text-indigo-300 hover:bg-indigo-500/40"
                          title={`Edit Step ${st.num}`}
                        >
                          Edit
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-extrabold truncate">{st.label}</div>
                    {st.value && !isCurrent && (
                      <div className="text-[10px] text-emerald-200 truncate">{st.value}</div>
                    )}
                  </div>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <ChevronRight className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[#172B4D]' : 'text-slate-400'}`} />
                  )}
                </button>
              );
            })}

            {/* Section 5: Details & Payment (Interactive & Editable in Admin Mode; Status Indicator in Student Mode) */}
            {isAdminMode ? (
              <button
                type="button"
                onClick={() => goToStep('detailsPayment')}
                className={`col-span-2 sm:col-span-1 text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  currentStep === 'detailsPayment'
                    ? 'bg-white text-[#172B4D] border-white shadow-lg'
                    : 'bg-white/5 text-slate-200 border-white/15 hover:bg-white/10'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      currentStep === 'detailsPayment' ? 'text-[#8DB600]' : 'text-slate-300'
                    }`}
                  >
                    <span>Step 4</span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        openStepHeaderEditor('detailsPayment');
                      }}
                      className="inline-flex items-center px-1.5 rounded bg-indigo-500/20 text-[9px] text-indigo-300 hover:bg-indigo-500/40"
                    >
                      Edit
                    </span>
                  </div>
                  <div className="text-xs font-extrabold truncate">{flowConfig.steps.detailsPayment.label}</div>
                </div>
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    currentStep === 'detailsPayment' ? 'text-[#8DB600]' : 'text-slate-300'
                  }`}
                />
              </button>
            ) : (
              <div className="col-span-2 sm:col-span-1 px-3 py-2.5 rounded-xl border bg-white/5 text-slate-300 border-white/10 flex items-center justify-between gap-2 opacity-80">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Step 5 & 6
                  </div>
                  <div className="text-xs font-extrabold truncate">{flowConfig.steps.detailsPayment.label}</div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {loading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <RefreshCw className="w-7 h-7 animate-spin text-[#8DB600] mx-auto" />
            <p className="text-sm font-medium text-slate-600">Loading domains and courses...</p>
          </div>
        )}

        {!loading && error && (
          <div className="bg-white rounded-2xl border border-red-200 p-10 text-center max-w-md mx-auto">
            <p className="text-sm font-semibold text-red-700 mb-4">{error}</p>
            <button
              type="button"
              onClick={fetchAllCareers}
              className="px-5 py-2 rounded-xl bg-[#8DB600] text-white text-xs font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* SECTION 1: CHOOSE DOMAIN                                     */}
        {/* ============================================================ */}
        {!loading && !error && currentStep === 'domain' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#172B4D]">Select a Technology Domain</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Choose a domain to filter beginner, intermediate, and advanced stage tracks.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                {isAdminMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setDomainDraft({
                        name: '',
                        description: '',
                        thumbnail: '',
                        thumbnailFit: 'cover',
                        active: true,
                      });
                      setDomainThumbMode('url');
                      setDomainThumbError(null);
                      setEditingDomainOriginalName(null);
                      setEditingDomainIdx('new');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 rounded-xl transition cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Domain</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => goToStep('stage', 'All', 'All', 'All')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#172B4D] bg-white border border-slate-200 hover:border-[#8DB600] px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  <span>Explore All Domains</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {domainGroups.map((dom) => {
                const isSelected = selectedDomain === dom.name;
                const resolvedThumb = dom.thumbnail ? getAccessibleImageUrl(dom.thumbnail) : '';
                const hasValidThumb = Boolean(resolvedThumb) && !failedDomainThumbs[dom.name];

                const openDomainEditor = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  const idx = (flowConfig.customDomains || []).findIndex(
                    (cd) => cd.name.toLowerCase() === dom.name.toLowerCase()
                  );
                  setDomainDraft({
                    name: dom.name,
                    description: dom.description || '',
                    thumbnail: dom.thumbnail || '',
                    thumbnailFit: 'cover',
                    active: dom.active,
                  });
                  setDomainThumbMode('url');
                  setDomainThumbError(null);
                  setEditingDomainOriginalName(dom.name);
                  setEditingDomainIdx(idx >= 0 ? idx : 'new');
                };

                const openDomainDelete = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  setDeleteDomainTarget({
                    name: dom.name,
                    count: dom.count,
                    sampleTitles: dom.sampleTitles,
                  });
                };

                return (
                  <div
                    key={dom.name}
                    onClick={() => goToStep('stage', dom.name, 'All', 'All')}
                    className={`relative text-left group bg-white rounded-2xl overflow-hidden border transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer flex flex-col justify-between ${
                      !dom.active ? 'opacity-60 border-dashed border-slate-300' : ''
                    } ${
                      isSelected
                        ? 'border-2 border-[#8DB600] ring-2 ring-[#8DB600]/20 shadow-lg'
                        : 'border-slate-200/90 hover:border-[#8DB600] shadow-xs'
                    }`}
                  >
                    {hasValidThumb && (
                      <div className="relative w-full h-36 sm:h-40 bg-slate-100 overflow-hidden border-b border-slate-100 shrink-0">
                        <DomainThumbnailImage
                          src={resolvedThumb}
                          alt={dom.name}
                          hoverZoom
                          onError={() =>
                            setFailedDomainThumbs((prev) => ({ ...prev, [dom.name]: true }))
                          }
                        />
                        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                          <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-slate-700 text-[11px] font-bold shadow-xs border border-slate-200/70">
                            {dom.count} {dom.count === 1 ? 'Track' : 'Tracks'}
                          </span>
                          {isAdminMode && (
                            <DomainCardAdminActions
                              overlay
                              onEdit={openDomainEditor}
                              onDelete={openDomainDelete}
                            />
                          )}
                        </div>
                        <div className="absolute bottom-2.5 left-3 z-20 w-8 h-8 rounded-lg bg-white/95 border border-lime-200 text-[#6F9300] flex items-center justify-center shadow-xs">
                          {getDomainIcon(dom.name)}
                        </div>
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        {!hasValidThumb && (
                          <div className="flex items-center justify-between gap-3 mb-4">
                            <div className="w-11 h-11 rounded-xl bg-lime-50 border border-lime-200 text-[#6F9300] flex items-center justify-center group-hover:scale-110 transition-transform">
                              {getDomainIcon(dom.name)}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                                {dom.count} {dom.count === 1 ? 'Track' : 'Tracks'}
                              </span>
                              {isAdminMode && (
                                <DomainCardAdminActions
                                  onEdit={openDomainEditor}
                                  onDelete={openDomainDelete}
                                />
                              )}
                            </div>
                          </div>
                        )}

                        <h3 className="text-lg font-extrabold text-[#172B4D] group-hover:text-[#6F9300] transition-colors">
                          {dom.name}
                        </h3>

                        {dom.description ? (
                          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{dom.description}</p>
                        ) : dom.sampleTitles.length > 0 ? (
                          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                            Includes: {dom.sampleTitles.join(', ')}
                          </p>
                        ) : null}

                        {dom.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {dom.skills.map((sk) => (
                              <span
                                key={sk}
                                className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/80 text-[10px] font-semibold text-slate-600"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#172B4D] group-hover:text-[#6F9300]">
                        <span>Choose Stage Next</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* SECTION 2: CHOOSE STAGE                                      */}
        {/* ============================================================ */}
        {!loading && !error && currentStep === 'stage' && (
          <div className="relative rounded-3xl bg-gradient-to-br from-white via-[#F9FCFF] to-[#F3FAF7] border border-slate-200/80 p-5 sm:p-8 overflow-hidden shadow-xs animate-in fade-in duration-200">
            {/* Subtle top-right network constellation backdrop */}
            <svg
              viewBox="0 0 420 180"
              className="pointer-events-none select-none absolute top-0 right-0 w-[340px] sm:w-[440px] h-auto opacity-55"
              aria-hidden="true"
            >
              <g fill="none" stroke="#CBD5E1" strokeWidth="1">
                <path d="M40 110 Q 160 20, 290 70 T 420 35" />
                <path d="M90 150 Q 210 60, 330 105 T 430 85" stroke="#BAE6FD" />
                <path d="M180 20 L 245 75 L 320 42 L 385 95" strokeDasharray="3 3" />
                <path d="M245 75 L 295 130 L 385 95" />
              </g>
              <g fill="#94A3B8">
                <circle cx="180" cy="20" r="3" />
                <circle cx="245" cy="75" r="3.5" fill="#86EFAC" />
                <circle cx="320" cy="42" r="3" fill="#93C5FD" />
                <circle cx="385" cy="95" r="3.5" fill="#C4B5FD" />
                <circle cx="295" cy="130" r="2.5" />
              </g>
            </svg>

            <div className="relative z-10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-[#6F9300] uppercase tracking-wider mb-1">
                    Domain: {selectedDomain === 'All' ? 'All Domains' : selectedDomain}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#172B4D]">
                    Choose Your Learning Stage
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Select Stage 1 (Beginner), Stage 2 (Intermediate), or Stage 3 (Advanced) to continue.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {activeStages.map((stage) => {
                  const realIdx = (flowConfig.stages || []).findIndex((s) => s.id === stage.id);
                  const count = domainFiltered.filter((c) => matchesStage(c, stage.id)).length;
                  const isSelected = selectedStage === stage.id;
                  const theme =
                    STAGE_VISUAL_THEME[stage.id as 'Beginner' | 'Intermediate' | 'Advanced'] ||
                    STAGE_VISUAL_THEME.Beginner;

                  return (
                    <div
                      key={stage.id}
                      onClick={() => goToStep('courses', selectedDomain, stage.id, 'All')}
                      className={`relative text-left group ${theme.cardBg} rounded-[20px] p-6 border transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer flex flex-col justify-between ${
                        stage.active === false ? 'opacity-60 border-dashed' : ''
                      } ${
                        isSelected
                          ? 'border-2 border-[#8DB600] ring-2 ring-[#8DB600]/20 shadow-lg'
                          : `${theme.cardBorder} shadow-[0_6px_22px_rgba(30,41,59,0.06)]`
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <span
                            className={`px-3.5 py-1 rounded-full text-xs font-bold ${theme.badgeBg} ${theme.badgeText}`}
                          >
                            {stage.stageNumber}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-600">
                              {count} {count === 1 ? 'Course Track' : 'Course Tracks'}
                            </span>
                            {isAdminMode && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStageDraft({
                                    ...stage,
                                    highlightsText: (stage.highlights || []).join(', '),
                                  });
                                  setEditingStageIdx(realIdx >= 0 ? realIdx : 0);
                                }}
                                className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition cursor-pointer"
                                title="Edit Stage (Admin Only)"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <h3 className={`text-[21px] font-extrabold tracking-tight transition-colors ${theme.titleColor}`}>
                          {stage.title}
                        </h3>

                        <p className="text-xs sm:text-[13px] text-slate-600 mt-2.5 leading-relaxed">
                          {stage.description}
                        </p>

                        <div className="mt-5 flex items-end justify-between gap-2">
                          <ul className="space-y-2.5 flex-1 min-w-0">
                            {(stage.highlights || []).map((h) => (
                              <li key={h} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                                <CheckCircle2 className={`w-4 h-4 shrink-0 ${theme.checkColor}`} />
                                <span className="truncate">{h}</span>
                              </li>
                            ))}
                          </ul>

                          <StageIllustration stageId={stage.id as 'Beginner' | 'Intermediate' | 'Advanced'} />
                        </div>
                      </div>

                      <div
                        className={`mt-6 pt-3.5 border-t ${theme.dividerColor} flex items-center justify-between text-xs font-bold ${theme.ctaColor}`}
                      >
                        <span>View Course Listing</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* SECTION 4: COURSE LISTING                                    */}
        {/* ============================================================ */}
        {!loading && !error && currentStep === 'courses' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Active Flow Selection Bar & Quick Switchers */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 mr-1">Active Path:</span>

                  <button
                    type="button"
                    onClick={() => goToStep('domain')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lime-50 border border-lime-200 text-xs font-bold text-[#5B7A00] hover:bg-lime-100 transition cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Domain: {selectedDomain}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToStep('stage')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-blue-800 hover:bg-blue-100 transition cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Stage: {selectedStage}</span>
                  </button>

                  {(selectedDomain !== 'All' || selectedStage !== 'All' || searchQuery) && (
                    <button
                      type="button"
                      onClick={handleBrowseAll}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 px-2 py-1 cursor-pointer"
                    >
                      Reset to All
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full lg:w-auto">
                  <div className="relative flex-1 lg:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter course title or skill..."
                      className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#8DB600] focus:bg-white"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {isAdminMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCareerRecord({
                          category: selectedDomain !== 'All' ? selectedDomain : 'Data & AI',
                          level: selectedStage !== 'All' ? selectedStage : 'Beginner to Advanced',
                          department: selectedDepartment !== 'All' ? selectedDepartment : '',
                        });
                        setCareerModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 rounded-xl transition cursor-pointer shrink-0 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Course</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Results Counter */}
            <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600 font-medium">
              <span>
                Showing <strong className="text-[#172B4D]">{exactMatches.length}</strong>{' '}
                {exactMatches.length === 1 ? 'course track' : 'course tracks'}
                {selectedDomain !== 'All' ? ` in ${selectedDomain}` : ''}
                {selectedStage !== 'All' ? ` (${selectedStage})` : ''}
                {selectedDepartment !== 'All' ? ` for ${selectedDepartment}` : ''}
              </span>
            </div>

            {/* Exact Matches Grid */}
            {exactMatches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {exactMatches.map((role) => (
                  <JobRoleCourseCard
                    key={role.id}
                    course={role}
                    isAdmin={isAdminMode}
                    onNavigate={(slug) => handleOpenCourseDetails(slug)}
                    onEdit={(c) => {
                      setEditingCareerRecord(c);
                      setCareerModalOpen(true);
                    }}
                    onPreview={(c) => handleOpenCourseDetails(c.slug)}
                    onTogglePublish={handleAdminTogglePublish}
                    onDelete={handleAdminDeleteCourse}
                    onManageJobs={(c) => onNavigate(`/admin/course-jobs?courseId=${c.id}`)}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#172B4D]">
                  No exact courses found for this Domain & Stage combination
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  Try widening your Stage filter, or browse all available tracks below.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => goToStep('courses', selectedDomain, 'All', 'All')}
                    className="px-4 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-bold cursor-pointer"
                  >
                    Show All Stages in {selectedDomain}
                  </button>
                  <button
                    type="button"
                    onClick={handleBrowseAll}
                    className="px-4 py-2 rounded-xl bg-[#8DB600] text-white text-xs font-bold cursor-pointer"
                  >
                    {flowConfig.browseAllLabel}
                  </button>
                </div>
              </div>
            )}

            {/* Recommended Additional Tracks in Domain */}
            {selectedDepartment !== 'All' && relatedInDomain.length > 0 && (
              <div className="pt-6 border-t border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#172B4D] flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#8DB600]" />
                    <span>More Career Tracks in {selectedDomain === 'All' ? 'Technology' : selectedDomain}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => goToStep('courses', selectedDomain, 'All', 'All')}
                    className="text-xs font-bold text-[#6F9300] hover:underline cursor-pointer"
                  >
                    View all in domain →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {relatedInDomain.map((role) => (
                    <JobRoleCourseCard
                      key={role.id}
                      course={role}
                      isAdmin={isAdminMode}
                      onNavigate={(slug) => handleOpenCourseDetails(slug)}
                      onEdit={(c) => {
                        setEditingCareerRecord(c);
                        setCareerModalOpen(true);
                      }}
                      onPreview={(c) => handleOpenCourseDetails(c.slug)}
                      onTogglePublish={handleAdminTogglePublish}
                      onDelete={handleAdminDeleteCourse}
                      onManageJobs={(c) => onNavigate(`/admin/course-jobs?courseId=${c.id}`)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* SECTION 5: DETAILS & PAYMENT (ADMIN ONLY EDIT & PREVIEW)     */}
        {/* ============================================================ */}
        {!loading && !error && isAdminMode && currentStep === 'detailsPayment' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
            {/* Left: Edit Payment Success & Failed Copy */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#172B4D] flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    <span>Edit Section 5: Details & Payment Flow</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure how Payment Successful (Yes) and Payment Failed (No) screens appear to students.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
                  <div className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Payment Successful? → YES (Unlock & Start Learning)</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Success Heading</label>
                    <input
                      type="text"
                      value={flowConfig.steps.detailsPayment.paymentSuccessTitle}
                      onChange={(e) =>
                        setFlowConfig((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            detailsPayment: { ...prev.steps.detailsPayment, paymentSuccessTitle: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Success Message</label>
                    <input
                      type="text"
                      value={flowConfig.steps.detailsPayment.paymentSuccessMessage}
                      onChange={(e) =>
                        setFlowConfig((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            detailsPayment: { ...prev.steps.detailsPayment, paymentSuccessMessage: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Start Learning CTA Button</label>
                    <input
                      type="text"
                      value={flowConfig.steps.detailsPayment.paymentSuccessCta}
                      onChange={(e) =>
                        setFlowConfig((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            detailsPayment: { ...prev.steps.detailsPayment, paymentSuccessCta: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200/80 space-y-3">
                  <div className="text-xs font-extrabold text-rose-800 uppercase tracking-wider flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" />
                    <span>Payment Successful? → NO (Retry to Course Details)</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Failure Heading</label>
                    <input
                      type="text"
                      value={flowConfig.steps.detailsPayment.paymentFailedTitle}
                      onChange={(e) =>
                        setFlowConfig((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            detailsPayment: { ...prev.steps.detailsPayment, paymentFailedTitle: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Failure Message</label>
                    <input
                      type="text"
                      value={flowConfig.steps.detailsPayment.paymentFailedMessage}
                      onChange={(e) =>
                        setFlowConfig((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            detailsPayment: { ...prev.steps.detailsPayment, paymentFailedMessage: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Retry CTA Button</label>
                    <input
                      type="text"
                      value={flowConfig.steps.detailsPayment.paymentRetryCta}
                      onChange={(e) =>
                        setFlowConfig((prev) => ({
                          ...prev,
                          steps: {
                            ...prev.steps,
                            detailsPayment: { ...prev.steps.detailsPayment, paymentRetryCta: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => persistConfig(flowConfig, 'Step 5 & 6 Payment Flow saved!')}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingConfig ? 'Saving...' : 'Save Details & Payment Configuration'}</span>
                </button>
              </div>
            </div>

            {/* Right: Live Student Screen Previews */}
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold text-[#172B4D]">Live Student Outcome Preview</h3>

                {/* Yes Branch */}
                <div className="rounded-2xl border border-emerald-200 overflow-hidden">
                  <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white text-center">
                    <CheckCircle2 className="w-7 h-7 mx-auto mb-1" />
                    <div className="text-sm font-extrabold">{flowConfig.steps.detailsPayment.paymentSuccessTitle}</div>
                    <div className="text-[11px] text-emerald-100">{flowConfig.steps.detailsPayment.paymentSuccessMessage}</div>
                  </div>
                  <div className="p-3 bg-white flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">Unlocks enrolled course & starts player</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('/payment/success')}
                      className="px-3 py-1.5 rounded-lg bg-lime-600 text-white text-xs font-bold cursor-pointer"
                    >
                      {flowConfig.steps.detailsPayment.paymentSuccessCta}
                    </button>
                  </div>
                </div>

                {/* No Branch */}
                <div className="rounded-2xl border border-rose-200 overflow-hidden">
                  <div className="bg-gradient-to-r from-red-600 to-rose-700 p-4 text-white text-center">
                    <XCircle className="w-7 h-7 mx-auto mb-1" />
                    <div className="text-sm font-extrabold">{flowConfig.steps.detailsPayment.paymentFailedTitle}</div>
                    <div className="text-[11px] text-red-100">{flowConfig.steps.detailsPayment.paymentFailedMessage}</div>
                  </div>
                  <div className="p-3 bg-white flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">Returns straight back to Course Details</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('/payment/failed')}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      {flowConfig.steps.detailsPayment.paymentRetryCta}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ===================================================================== */}
      {/* ADMIN-ONLY MODALS (Never rendered in Student Portal)                  */}
      {/* ===================================================================== */}
      {isAdminMode && editingStepHeader && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleSaveStepHeader}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                Edit Step Label & Section Header
              </h3>
              <button
                type="button"
                onClick={() => setEditingStepHeader(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Step Pill Label</label>
                <input
                  type="text"
                  value={stepHeaderDraft.label}
                  onChange={(e) => setStepHeaderDraft((p) => ({ ...p, label: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Page Heading</label>
                <input
                  type="text"
                  value={stepHeaderDraft.heading}
                  onChange={(e) => setStepHeaderDraft((p) => ({ ...p, heading: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Subtitle</label>
                <textarea
                  rows={2}
                  value={stepHeaderDraft.subtitle}
                  onChange={(e) => setStepHeaderDraft((p) => ({ ...p, subtitle: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Top Eyebrow Badge</label>
                  <input
                    type="text"
                    value={stepHeaderDraft.badgeText}
                    onChange={(e) => setStepHeaderDraft((p) => ({ ...p, badgeText: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Browse All Button</label>
                  <input
                    type="text"
                    value={stepHeaderDraft.browseAllLabel}
                    onChange={(e) => setStepHeaderDraft((p) => ({ ...p, browseAllLabel: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingStepHeader(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Section</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Domain Add / Edit Modal (Admin Only) */}
      {isAdminMode && editingDomainIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const trimmedName = domainDraft.name.trim();
              if (!trimmedName || savingDomainModal) return;

              setSavingDomainModal(true);
              try {
                const originalLower = editingDomainOriginalName?.trim().toLowerCase() || null;
                const newLower = trimmedName.toLowerCase();

                const list = [...(flowConfig.customDomains || [])];
                const item = {
                  name: trimmedName,
                  description: domainDraft.description.trim(),
                  thumbnail: domainDraft.thumbnail.trim(),
                  thumbnailFit: domainDraft.thumbnailFit,
                  active: domainDraft.active,
                };

                if (originalLower) {
                  // Editing an existing domain (whether previously customized or career-derived)
                  const idxByOrig =
                    typeof editingDomainIdx === 'number' && editingDomainIdx >= 0 && editingDomainIdx < list.length
                      ? editingDomainIdx
                      : list.findIndex((d) => String(d.name || '').trim().toLowerCase() === originalLower);

                  if (idxByOrig >= 0) {
                    list[idxByOrig] = item;
                  } else {
                    list.push(item);
                  }

                  // Deduplicate any other entry matching the target name
                  const deduped = list.filter(
                    (d, i) =>
                      i === (idxByOrig >= 0 ? idxByOrig : list.length - 1) ||
                      String(d.name || '').trim().toLowerCase() !== newLower
                  );
                  list.length = 0;
                  list.push(...deduped);

                  // If domain was renamed, migrate existing career tracks from originalName -> trimmedName
                  if (originalLower !== newLower) {
                    const matchingCareers = allCareers.filter(
                      (c) => String(c.category || 'Technology').trim().toLowerCase() === originalLower
                    );
                    if (matchingCareers.length > 0) {
                      await Promise.all(
                        matchingCareers.map((c) =>
                          updateAdminCareer(c.id, { category: trimmedName }).catch((err) =>
                            console.warn('Failed to update career domain category:', c.id, err)
                          )
                        )
                      );
                      setAllCareers((prev) =>
                        prev.map((c) =>
                          String(c.category || 'Technology').trim().toLowerCase() === originalLower
                            ? { ...c, category: trimmedName }
                            : c
                        )
                      );
                      try {
                        localStorage.setItem('ingage_curriculum_sync', Date.now().toString());
                        window.dispatchEvent(new CustomEvent('ingage_career_sync'));
                        window.dispatchEvent(new CustomEvent('ingage_curriculum_sync'));
                      } catch {}
                    }
                    if (selectedDomain.trim().toLowerCase() === originalLower) {
                      setSelectedDomain(trimmedName);
                    }
                  }
                } else {
                  // Truly adding a brand-new domain
                  const existIdx = list.findIndex((d) => String(d.name || '').trim().toLowerCase() === newLower);
                  if (existIdx >= 0) list[existIdx] = item;
                  else list.push(item);
                }

                setFailedDomainThumbs((prev) => {
                  const next = { ...prev };
                  delete next[trimmedName];
                  if (editingDomainOriginalName) delete next[editingDomainOriginalName];
                  return next;
                });

                setEditingDomainIdx(null);
                setEditingDomainOriginalName(null);
                const nextHidden = (flowConfig.hiddenDomains || []).filter(
                  (h) => String(h || '').trim().toLowerCase() !== newLower
                );
                await persistConfig(
                  { ...flowConfig, customDomains: list, hiddenDomains: nextHidden },
                  originalLower ? 'Domain updated!' : 'Domain added!'
                );
              } finally {
                setSavingDomainModal(false);
              }
            }}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingDomainOriginalName ? 'Edit Domain' : 'Add Domain'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingDomainIdx(null);
                  setEditingDomainOriginalName(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Domain Name</label>
                <input
                  type="text"
                  required
                  value={domainDraft.name}
                  onChange={(e) => setDomainDraft((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Cloud Computing"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={domainDraft.description}
                  onChange={(e) => setDomainDraft((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Optional overview shown on Domain card"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {/* Domain Thumbnail: Two Options (URL Format / Upload Format) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-bold text-slate-700">
                    Domain Thumbnail <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setDomainThumbMode('url');
                        setDomainThumbError(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                        domainThumbMode === 'url'
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Link2 className="w-3 h-3" />
                      <span>URL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDomainThumbMode('upload');
                        setDomainThumbError(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                        domainThumbMode === 'upload'
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload</span>
                    </button>
                  </div>
                </div>

                {domainThumbMode === 'url' ? (
                  <input
                    type="url"
                    value={domainDraft.thumbnail}
                    onChange={(e) => {
                      setDomainThumbError(null);
                      setDomainDraft((p) => ({ ...p, thumbnail: e.target.value }));
                    }}
                    placeholder="https://example.com/domain-thumbnail.png"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                ) : (
                  <label className="flex flex-col items-center justify-center gap-1.5 w-full px-4 py-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-indigo-50/40 hover:border-indigo-400 transition cursor-pointer text-center">
                    {uploadingDomainThumb ? (
                      <div className="flex items-center gap-2 text-indigo-600 font-bold">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading thumbnail...</span>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-indigo-600" />
                        <span className="font-bold text-slate-700">
                          Click to upload domain thumbnail
                        </span>
                        <span className="text-[11px] text-slate-400">
                          PNG, JPG, WebP, or SVG — automatically fitted to card size
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingDomainThumb}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingDomainThumb(true);
                        setDomainThumbError(null);
                        try {
                          const res = await uploadMediaFile(file, 'thumbnail');
                          if (res?.url) {
                            setDomainDraft((p) => ({ ...p, thumbnail: res.url }));
                            setFailedDomainThumbs((prev) => {
                              const next = { ...prev };
                              delete next[domainDraft.name.trim()];
                              return next;
                            });
                          } else {
                            setDomainThumbError(res?.error || 'Upload failed.');
                          }
                        } catch (err: any) {
                          setDomainThumbError(
                            err?.response?.data?.error ||
                              err?.response?.data?.message ||
                              err?.message ||
                              'Thumbnail upload failed.'
                          );
                        } finally {
                          setUploadingDomainThumb(false);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                )}

                {domainThumbError && (
                  <p className="text-[11px] font-semibold text-rose-600">{domainThumbError}</p>
                )}

                {domainDraft.thumbnail && (
                  <div className="space-y-2">
                    <div className="relative w-full h-36 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <DomainThumbnailImage
                        src={getAccessibleImageUrl(domainDraft.thumbnail)}
                        alt="Domain thumbnail preview"
                      />
                    </div>
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setDomainDraft((p) => ({ ...p, thumbnail: '' }))}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>Remove Thumbnail</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={domainDraft.active}
                  onChange={(e) => setDomainDraft((p) => ({ ...p, active: e.target.checked }))}
                />
                <span>Visible to Students</span>
              </label>
            </div>

            <div className="flex justify-between items-center pt-2">
              {editingDomainOriginalName ? (
                <button
                  type="button"
                  onClick={() => {
                    const matchedGroup = domainGroups.find(
                      (d) => d.name.toLowerCase() === editingDomainOriginalName.toLowerCase()
                    );
                    setDeleteDomainTarget({
                      name: editingDomainOriginalName,
                      count: matchedGroup?.count || 0,
                      sampleTitles: matchedGroup?.sampleTitles || [],
                    });
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingDomainIdx(null);
                    setEditingDomainOriginalName(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingDomainThumb || savingDomainModal}
                  className="px-4 py-2 rounded-xl bg-indigo-600 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {savingDomainModal ? 'Saving...' : 'Save Domain'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Domain Confirmation Modal (Admin Only) */}
      {isAdminMode && deleteDomainTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Delete Domain
                  </h3>
                  <p className="text-xs text-slate-500">
                    {deleteDomainTarget.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingDomainLoading}
                onClick={() => setDeleteDomainTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteDomainTarget.count > 0 ? (
              <div className="space-y-2 text-xs text-slate-600">
                <p>
                  <strong>{deleteDomainTarget.name}</strong> currently includes{' '}
                  <strong>{deleteDomainTarget.count}</strong> career{' '}
                  {deleteDomainTarget.count === 1 ? 'track' : 'tracks'}
                  {deleteDomainTarget.sampleTitles.length > 0
                    ? ` (${deleteDomainTarget.sampleTitles.join(', ')})`
                    : ''}
                  .
                </p>
                <p className="text-slate-500">
                  Choose whether to remove only the domain card from this flow or permanently delete the domain and its tracks.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                Are you sure you want to delete the <strong>{deleteDomainTarget.name}</strong> domain card?
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingDomainLoading}
                onClick={() => setDeleteDomainTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              {deleteDomainTarget.count > 0 ? (
                <>
                  <button
                    type="button"
                    disabled={deletingDomainLoading}
                    onClick={() => handleDeleteDomain('hide_only')}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {deletingDomainLoading ? 'Removing...' : 'Remove Domain Only'}
                  </button>
                  <button
                    type="button"
                    disabled={deletingDomainLoading}
                    onClick={() => handleDeleteDomain('delete_with_tracks')}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {deletingDomainLoading ? 'Deleting...' : 'Delete Domain & Tracks'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={deletingDomainLoading}
                  onClick={() => handleDeleteDomain('delete_with_tracks')}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {deletingDomainLoading ? 'Deleting...' : 'Delete Domain'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stage Edit Modal (Admin Only) */}
      {isAdminMode && editingStageIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const stages = [...flowConfig.stages];
              stages[editingStageIdx] = {
                ...stages[editingStageIdx],
                stageNumber: stageDraft.stageNumber.trim() || stages[editingStageIdx].stageNumber,
                title: stageDraft.title.trim() || stages[editingStageIdx].title,
                description: stageDraft.description.trim(),
                highlights: stageDraft.highlightsText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
                active: stageDraft.active !== false,
              };
              setEditingStageIdx(null);
              await persistConfig({ ...flowConfig, stages }, 'Stage updated!');
            }}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Edit Stage Card</h3>
              <button
                type="button"
                onClick={() => setEditingStageIdx(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Stage Badge</label>
                  <input
                    type="text"
                    value={stageDraft.stageNumber}
                    onChange={(e) => setStageDraft((p) => ({ ...p, stageNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Title</label>
                  <input
                    type="text"
                    value={stageDraft.title}
                    onChange={(e) => setStageDraft((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={stageDraft.description}
                  onChange={(e) => setStageDraft((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Highlights (comma-separated)</label>
                <input
                  type="text"
                  value={stageDraft.highlightsText}
                  onChange={(e) => setStageDraft((p) => ({ ...p, highlightsText: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stageDraft.active !== false}
                  onChange={(e) => setStageDraft((p) => ({ ...p, active: e.target.checked }))}
                />
                <span>Visible to Students</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingStageIdx(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
              >
                Save Stage
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Course / Career Edit Modal (Admin Only - Section 4) */}
      {isAdminMode && (
        <EditCareerModal
          isOpen={careerModalOpen}
          onClose={() => {
            setCareerModalOpen(false);
            setEditingCareerRecord(null);
          }}
          career={editingCareerRecord}
          availableDomains={domainGroups.map((d) => d.name)}
          allCourses={adminAllCourses}
          onSuccess={() => {
            fetchAllCareers();
          }}
          onShowToast={notify}
        />
      )}
    </div>
  );
};

export default DomainCourseFlowPage;
