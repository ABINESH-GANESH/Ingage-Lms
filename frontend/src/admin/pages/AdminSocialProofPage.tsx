import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  Save,
  RotateCcw,
  ExternalLink,
  Plus,
  Trash2,
  Check,
  Building2,
  Sparkles,
  Users,
  Eye,
  AlertCircle,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  UploadCloud,
  Camera,
  Loader2,
  CheckCircle2,
  Link as LinkIcon,
  HelpCircle,
} from 'lucide-react';
import {
  SocialProofData,
  HiringPartnerItem,
  getSocialProof,
  saveSocialProof,
  DEFAULT_SOCIAL_PROOF,
  PRESET_PARTNER_LOGOS,
  uploadSocialProofImage,
} from '../../api/socialProofApi';
import {
  MissionSectionData,
  DEFAULT_MISSION_DATA,
  getMissionData,
  saveMissionData,
  uploadMissionImage,
} from '../../api/missionApi';

interface AdminSocialProofPageProps {
  onNavigate?: (path: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const MISSION_PRESETS = [
  {
    id: 'original',
    title: 'Collaborative Classroom',
    url: '/education-industry-mission.jpg',
  },
  {
    id: 'tech-lab',
    title: 'Tech Coding Lab',
    url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=900&auto=format&fit=crop',
  },
  {
    id: 'creative-team',
    title: 'Creative Project Workshop',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=900&auto=format&fit=crop',
  },
  {
    id: 'interactive-studio',
    title: 'Interactive Tech Studio',
    url: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=900&auto=format&fit=crop',
  },
];

export function AdminSocialProofPage({ onNavigate, onShowToast }: AdminSocialProofPageProps) {
  const [data, setData] = useState<SocialProofData>(DEFAULT_SOCIAL_PROOF);
  const [missionData, setMissionData] = useState<MissionSectionData>(DEFAULT_MISSION_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'rating' | 'avatars' | 'partners' | 'mission'>('rating');

  // Mission Image Source Mode: 'upload' (Option 1) vs 'url' (Option 2)
  const [missionImageMode, setMissionImageMode] = useState<'upload' | 'url'>('upload');
  const [customMissionUrl, setCustomMissionUrl] = useState('');
  const [uploadingMissionImg, setUploadingMissionImg] = useState(false);
  const missionFileInputRef = useRef<HTMLInputElement | null>(null);

  // Form state for adding a new hiring partner
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerPreset, setNewPartnerPreset] = useState('intel');
  const [newPartnerCustomLogo, setNewPartnerCustomLogo] = useState('');
  const [useCustomLogo, setUseCustomLogo] = useState(false);

  // Device upload state & refs for Social Proof
  const avatarFileInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const partnerLogoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatarIdx, setUploadingAvatarIdx] = useState<number | null>(null);
  const [uploadingPartnerLogo, setUploadingPartnerLogo] = useState(false);
  const [avatarUploadSource, setAvatarUploadSource] = useState<Record<number, boolean>>({});

  useEffect(() => {
    // Check if ?tab=mission is present in URL
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'mission') {
      setActiveTab('mission');
    }

    Promise.all([getSocialProof(), getMissionData()])
      .then(([socialRes, missionRes]) => {
        if (socialRes) setData(socialRes);
        if (missionRes) {
          setMissionData(missionRes);
          setCustomMissionUrl(missionRes.imageUrl || '');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (activeTab === 'mission') {
        await saveMissionData(missionData);
        if (onShowToast) {
          onShowToast('Our Mission & Foundation section updated successfully!', 'success');
        }
      } else {
        await saveSocialProof(data);
        if (onShowToast) {
          onShowToast('Social Proof & Hiring Partners updated successfully!', 'success');
        }
      }
    } catch {
      if (onShowToast) {
        onShowToast('Failed to save changes. Please try again.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (activeTab === 'mission') {
      if (window.confirm('Reset Our Mission & Foundation image and text back to defaults?')) {
        setMissionData(DEFAULT_MISSION_DATA);
        setCustomMissionUrl(DEFAULT_MISSION_DATA.imageUrl);
        if (onShowToast) {
          onShowToast('Reset mission section to default values. Click "Save & Publish" to apply.', 'info');
        }
      }
    } else {
      if (window.confirm('Reset all social proof fields and hiring partners back to defaults?')) {
        setData(DEFAULT_SOCIAL_PROOF);
        setAvatarUploadSource({});
        if (onShowToast) {
          onShowToast('Reset to default values. Click "Save & Publish" to apply.', 'info');
        }
      }
    }
  };

  // Upload student avatar directly from device
  const handleAvatarFileUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      if (onShowToast) onShowToast('Please select a valid image file (PNG, JPG, WebP, SVG).', 'error');
      return;
    }

    setUploadingAvatarIdx(idx);
    try {
      const uploadedUrl = await uploadSocialProofImage(file);
      setData((prev) => {
        const updated = [...prev.avatars];
        updated[idx] = uploadedUrl;
        return { ...prev, avatars: updated };
      });
      setAvatarUploadSource((prev) => ({ ...prev, [idx]: true }));
      if (onShowToast) {
        onShowToast(`Avatar #${idx + 1} uploaded successfully from device!`, 'success');
      }
    } catch (err: any) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to upload image. Please try again.', 'error');
      }
    } finally {
      setUploadingAvatarIdx(null);
      if (e.target) e.target.value = '';
    }
  };

  // Reset a single avatar to default portrait
  const handleResetAvatar = (idx: number) => {
    setData((prev) => {
      const updated = [...prev.avatars];
      updated[idx] = DEFAULT_SOCIAL_PROOF.avatars[idx];
      return { ...prev, avatars: updated };
    });
    setAvatarUploadSource((prev) => ({ ...prev, [idx]: false }));
    if (onShowToast) {
      onShowToast(`Avatar #${idx + 1} reset to default portrait.`, 'info');
    }
  };

  // Upload custom hiring partner logo from device
  const handlePartnerLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      if (onShowToast) onShowToast('Please select a valid logo image file (PNG, SVG, JPG, WebP).', 'error');
      return;
    }

    setUploadingPartnerLogo(true);
    try {
      const uploadedUrl = await uploadSocialProofImage(file);
      setNewPartnerCustomLogo(uploadedUrl);
      setUseCustomLogo(true);
      if (onShowToast) {
        onShowToast('Partner logo uploaded successfully!', 'success');
      }
    } catch (err: any) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to upload logo image.', 'error');
      }
    } finally {
      setUploadingPartnerLogo(false);
      if (e.target) e.target.value = '';
    }
  };

  // Upload Our Mission Image from device (Option 1)
  const handleMissionFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      if (onShowToast) onShowToast('Please select a valid image file (JPG, PNG, WebP).', 'error');
      return;
    }

    setUploadingMissionImg(true);
    try {
      const uploadedUrl = await uploadMissionImage(file);
      setMissionData((prev) => ({
        ...prev,
        imageUrl: uploadedUrl,
      }));
      setCustomMissionUrl(uploadedUrl);
      if (onShowToast) {
        onShowToast('Mission image uploaded from device successfully!', 'success');
      }
    } catch (err: any) {
      if (onShowToast) {
        onShowToast(err.message || 'Failed to upload mission image.', 'error');
      }
    } finally {
      setUploadingMissionImg(false);
      if (e.target) e.target.value = '';
    }
  };

  // Add hiring partner
  const handleAddPartner = () => {
    if (!newPartnerName.trim()) {
      if (onShowToast) onShowToast('Please enter a partner company name', 'error');
      return;
    }

    const newPartner: HiringPartnerItem = {
      id: `partner-${Date.now()}`,
      name: newPartnerName.trim(),
      presetKey: useCustomLogo ? undefined : newPartnerPreset,
      logoUrl: useCustomLogo && newPartnerCustomLogo ? newPartnerCustomLogo : undefined,
    };

    setData({
      ...data,
      partners: [...data.partners, newPartner],
    });

    setNewPartnerName('');
    setNewPartnerCustomLogo('');
    setUseCustomLogo(false);
    if (onShowToast) {
      onShowToast(`Added "${newPartner.name}" to hiring partners!`, 'success');
    }
  };

  // Remove hiring partner
  const handleRemovePartner = (id: string) => {
    setData({
      ...data,
      partners: data.partners.filter((p) => p.id !== id),
    });
  };

  // Move partner up/down in the marquee order
  const handleMovePartner = (index: number, direction: 'up' | 'down') => {
    const newPartners = [...data.partners];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newPartners.length) return;

    const temp = newPartners[index];
    newPartners[index] = newPartners[targetIdx];
    newPartners[targetIdx] = temp;

    setData({
      ...data,
      partners: newPartners,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Header Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                  Landing Page Editor
                </span>
                <span className="text-slate-400 text-xs">•</span>
                <span className="text-xs text-slate-500 font-medium">
                  {activeTab === 'mission' ? 'Our Mission & Foundation' : 'Hero Section'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                {activeTab === 'mission'
                  ? 'Our Mission & Foundation Section'
                  : 'Hero Social Proof & Hiring Partners'}
              </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors border border-slate-200 cursor-pointer"
                title="Reset to default settings"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 text-xs font-semibold transition-colors border border-slate-300 shadow-2xs cursor-pointer"
                  title="View Landing Page"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                  <span>View Landing Page</span>
                  <ExternalLink className="w-3 h-3 text-slate-400 ml-0.5" />
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-bold transition-all shadow-sm hover:shadow-md cursor-pointer disabled:opacity-70"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* 1. LIVE WYSIWYG PREVIEW CONTAINER (THE EXACT SAME UI FROM THE LANDING PAGE) */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {activeTab === 'mission'
                  ? 'Live Preview: Our Mission & Foundation Section'
                  : 'Live Interactive Preview (Same UI as Landing Page)'}
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Updates in real-time as you edit below
            </span>
          </div>

          {/* DYNAMIC LIVE PREVIEW: MISSION vs HERO */}
          {activeTab === 'mission' ? (
            /* MISSION LIVE PREVIEW */
            <div className="p-6 sm:p-10 bg-gradient-to-b from-slate-50 via-white to-slate-50">
              <div className="max-w-5xl mx-auto bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-[0_10px_35px_-10px_rgba(79,70,229,0.12)]">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                  {/* Left Image Preview */}
                  <div className="lg:col-span-5 relative">
                    <div className="relative rounded-3xl overflow-hidden shadow-xl border border-slate-100 bg-slate-100">
                      <img
                        src={missionData.imageUrl || '/education-industry-mission.jpg'}
                        alt={missionData.altText || 'Mission Image'}
                        className="w-full h-auto object-cover block"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=900&auto=format&fit=crop';
                        }}
                      />
                    </div>
                  </div>

                  {/* Right Content Preview */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#143B7D] uppercase tracking-wider">
                      <Users className="w-4 h-4 text-[#8DB600]" />
                      <span>{missionData.eyebrow || 'OUR MISSION & FOUNDATION'}</span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl lg:text-[34px] font-black text-slate-900 tracking-tight leading-tight">
                      {missionData.title ? (
                        missionData.title
                      ) : (
                        <>
                          Bridging the Gap Between <span className="text-[#8DB600]">Education</span> <span className="text-[#143B7D]">and Industry</span>
                        </>
                      )}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                      {missionData.description1}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                      {missionData.description2}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* HERO SOCIAL PROOF PREVIEW */
            <div className="p-6 sm:p-10 bg-gradient-to-b from-[#f8faff] via-[#f3f7fd] to-[#edf3fc]">
              <div className="max-w-2xl bg-white/90 backdrop-blur-md rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-[0_10px_30px_-10px_rgba(20,59,125,0.08)] space-y-5">
                {/* Row 1: Student Avatars & Star Reviews */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Overlapping Avatars */}
                  <div className="flex items-center">
                    <div className="flex -space-x-2.5 overflow-hidden">
                      {data.avatars.map((url, idx) => (
                        <img
                          key={idx}
                          className="inline-block h-10 w-10 rounded-full ring-2 ring-white object-cover shadow-2xs"
                          src={url}
                          alt={`Student ${idx + 1}`}
                        />
                      ))}
                      <div className="inline-flex items-center justify-center h-10 w-10 rounded-full ring-2 ring-white bg-[#143B7D] text-white text-xs font-bold shadow-2xs">
                        {data.avatarBadgeText}
                      </div>
                    </div>
                  </div>

                  {/* Rating & Text */}
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center text-amber-400">
                        {Array.from({ length: data.starCount }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <span className="text-sm font-bold text-slate-900">
                        {data.rating}{data.ratingMax}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      {data.reviewCountText} • {data.alumniText}
                    </p>
                  </div>
                </div>

                {/* Row 2: Hiring Partners Marquee Strip */}
                <div className="pt-2 w-full border-t border-slate-100/90">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5">
                    <div className="shrink-0 flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] whitespace-nowrap">
                        {data.partnerLabel}
                      </span>
                    </div>

                    {/* Marquee Strip Preview */}
                    <div className="relative overflow-x-auto py-1 scrollbar-none w-full">
                      <div className="flex gap-2.5 items-center w-max">
                        {data.partners.map((partner, idx) => (
                          <div
                            key={partner.id || idx}
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-800"
                          >
                            {partner.logoUrl ? (
                              <img
                                src={partner.logoUrl}
                                alt={partner.name}
                                className="w-4 h-4 object-contain"
                              />
                            ) : partner.presetKey && PRESET_PARTNER_LOGOS[partner.presetKey] ? (
                              PRESET_PARTNER_LOGOS[partner.presetKey].logo
                            ) : (
                              <Building2 className="w-4 h-4 text-slate-400" />
                            )}
                            <span>{partner.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. EDITING CONTROLS TABS */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          {/* Navigation Sub-Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('rating')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'rating'
                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>1. Rating &amp; Review Text</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('avatars')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'avatars'
                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>2. Student Avatars ({data.avatars.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('partners')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'partners'
                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>3. Hiring Partners ({data.partners.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('mission')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'mission'
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
              <span>4. Mission &amp; Foundation Image</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-600 text-white">
                New
              </span>
            </button>
          </div>

          {/* TAB 1: RATING & REVIEW TEXT */}
          {activeTab === 'rating' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-200">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Rating Score
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={data.rating}
                      onChange={(e) => setData({ ...data, rating: e.target.value })}
                      placeholder="4.9"
                      className="w-24 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                    />
                    <input
                      type="text"
                      value={data.ratingMax}
                      onChange={(e) => setData({ ...data, ratingMax: e.target.value })}
                      placeholder="/5"
                      className="w-20 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-500 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Star Display Count (1 to 5)
                  </label>
                  <div className="flex items-center gap-3">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setData({ ...data, starCount: num })}
                        className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1 ${
                          data.starCount === num
                            ? 'bg-amber-50 border-amber-300 text-amber-700 font-bold'
                            : 'border-slate-200 hover:border-slate-300 text-slate-600'
                        }`}
                      >
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span className="text-xs">{num}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Avatar Circle Badge Text
                  </label>
                  <input
                    type="text"
                    value={data.avatarBadgeText}
                    onChange={(e) => setData({ ...data, avatarBadgeText: e.target.value })}
                    placeholder="+18k"
                    className="w-32 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Review Count Text
                  </label>
                  <input
                    type="text"
                    value={data.reviewCountText}
                    onChange={(e) => setData({ ...data, reviewCountText: e.target.value })}
                    placeholder="From 18,500+ reviews"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Alumni Placements Text
                  </label>
                  <input
                    type="text"
                    value={data.alumniText}
                    onChange={(e) => setData({ ...data, alumniText: e.target.value })}
                    placeholder="Alumni hired at Google, Amazon & Microsoft"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Hiring Partners Marquee Label
                  </label>
                  <input
                    type="text"
                    value={data.partnerLabel}
                    onChange={(e) => setData({ ...data, partnerLabel: e.target.value })}
                    placeholder="Hiring Partners:"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STUDENT AVATARS */}
          {activeTab === 'avatars' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200/70 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <div className="text-xs text-purple-900 leading-relaxed">
                  <span className="font-bold">Two Ways to Update Portraits:</span> You can either click on any student avatar thumbnail or click the <strong>&quot;Upload Image&quot;</strong> button to select a photo file directly from your computer/device, or paste an external image URL.
                </div>
              </div>

              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Student Avatar Image URLs (4 Portraits)
                    </label>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Upload photos directly from your device or paste custom image URLs.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.avatars.map((url, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-purple-300 transition-all space-y-3"
                    >
                      <div className="flex items-center gap-3">
                        {/* Interactive Clickable Avatar Thumbnail */}
                        <div
                          onClick={() => avatarFileInputRefs.current[idx]?.click()}
                          className="relative group cursor-pointer shrink-0"
                          title="Click to choose image from your device"
                        >
                          <img
                            src={url}
                            alt={`Avatar ${idx + 1}`}
                            className="w-13 h-13 rounded-full object-cover ring-2 ring-purple-200 group-hover:ring-purple-500 transition-all shadow-xs"
                          />
                          <div className="absolute inset-0 rounded-full bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                            <Camera className="w-4 h-4 drop-shadow" />
                          </div>
                          {uploadingAvatarIdx === idx && (
                            <div className="absolute inset-0 rounded-full bg-slate-900/60 flex items-center justify-center text-white">
                              <Loader2 className="w-4 h-4 animate-spin" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5 mb-1.5">
                            <span className="text-xs font-bold text-slate-900">
                              Avatar #{idx + 1}
                            </span>
                            {avatarUploadSource[idx] && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                From Device
                              </span>
                            )}
                          </div>

                          {/* Hidden File Input for Device Upload */}
                          <input
                            ref={(el) => (avatarFileInputRefs.current[idx] = el)}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleAvatarFileUpload(idx, e)}
                            className="hidden"
                          />

                          {/* Dual Action Buttons */}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => avatarFileInputRefs.current[idx]?.click()}
                              disabled={uploadingAvatarIdx === idx}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-colors border border-purple-200 cursor-pointer disabled:opacity-50"
                            >
                              <Camera className="w-3.5 h-3.5 text-purple-600" />
                              <span>{uploadingAvatarIdx === idx ? 'Uploading...' : 'Upload Image'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleResetAvatar(idx)}
                              className="px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-xs font-medium transition-colors cursor-pointer"
                              title="Reset back to default portrait"
                            >
                              Reset
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* URL Text Input */}
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Direct Image URL:
                        </span>
                        <input
                          type="url"
                          value={url}
                          onChange={(e) => {
                            const newAvatars = [...data.avatars];
                            newAvatars[idx] = e.target.value;
                            setData({ ...data, avatars: newAvatars });
                            setAvatarUploadSource((prev) => ({ ...prev, [idx]: false }));
                          }}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-purple-500"
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HIRING PARTNERS */}
          {activeTab === 'partners' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Add Partner Form */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                  Add New Hiring Partner
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={newPartnerName}
                      onChange={(e) => setNewPartnerName(e.target.value)}
                      placeholder="e.g. Infosys, Cisco, IBM"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Logo Source
                    </label>
                    <select
                      value={useCustomLogo ? 'custom' : newPartnerPreset}
                      onChange={(e) => {
                        if (e.target.value === 'custom') {
                          setUseCustomLogo(true);
                        } else {
                          setUseCustomLogo(false);
                          setNewPartnerPreset(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-purple-500 cursor-pointer"
                    >
                      <option value="intel">Preset: Intel (Blue)</option>
                      <option value="adobe">Preset: Adobe (Red)</option>
                      <option value="salesforce">Preset: Salesforce (Cyan)</option>
                      <option value="google">Preset: Google (Multi-color)</option>
                      <option value="amazon">Preset: Amazon (Orange)</option>
                      <option value="microsoft">Preset: Microsoft (Colors)</option>
                      <option value="meta">Preset: Meta (Blue)</option>
                      <option value="nvidia">Preset: NVIDIA (Green)</option>
                      <option value="apple">Preset: Apple (Dark)</option>
                      <option value="netflix">Preset: Netflix (Red)</option>
                      <option value="spotify">Preset: Spotify (Green)</option>
                      <option value="custom">Custom Image / Device Upload</option>
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <button
                      type="button"
                      onClick={handleAddPartner}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Partner</span>
                    </button>
                  </div>
                </div>

                {/* Custom Logo Upload option */}
                {useCustomLogo && (
                  <div className="p-3.5 rounded-xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                      ref={partnerLogoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePartnerLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => partnerLogoInputRef.current?.click()}
                      disabled={uploadingPartnerLogo}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold border border-purple-200 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{uploadingPartnerLogo ? 'Uploading...' : 'Upload Logo from Device'}</span>
                    </button>
                    <input
                      type="url"
                      value={newPartnerCustomLogo}
                      onChange={(e) => setNewPartnerCustomLogo(e.target.value)}
                      placeholder="Or paste custom logo URL (https://...)"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800"
                    />
                  </div>
                )}
              </div>

              {/* Partners List */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Active Hiring Partners in Marquee ({data.partners.length})
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {data.partners.map((partner, idx) => (
                    <div
                      key={partner.id || idx}
                      className="p-3 rounded-xl border border-slate-200 bg-white shadow-2xs flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                          {partner.logoUrl ? (
                            <img src={partner.logoUrl} alt={partner.name} className="w-4 h-4 object-contain" />
                          ) : partner.presetKey && PRESET_PARTNER_LOGOS[partner.presetKey] ? (
                            PRESET_PARTNER_LOGOS[partner.presetKey].logo
                          ) : (
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </div>
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {partner.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMovePartner(idx, 'up')}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-20 cursor-pointer"
                          title="Move left in marquee"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === data.partners.length - 1}
                          onClick={() => handleMovePartner(idx, 'down')}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-20 cursor-pointer"
                          title="Move right in marquee"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePartner(partner.id)}
                          className="p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                          title="Delete partner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: OUR MISSION & FOUNDATION IMAGE & CONTENT */}
          {activeTab === 'mission' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Image Editor Card */}
              <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-indigo-600" />
                      <span>Our Mission Section Image</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Choose whether to upload an image from your device or provide a direct image URL.
                    </p>
                  </div>

                  {/* TWO OPTIONS SEGMENTED SWITCH */}
                  <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setMissionImageMode('upload')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        missionImageMode === 'upload'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Option 1: Upload from Device</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMissionImageMode('url')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        missionImageMode === 'url'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>Option 2: Image URL</span>
                    </button>
                  </div>
                </div>

                {/* OPTION 1: UPLOAD FROM DEVICE */}
                {missionImageMode === 'upload' && (
                  <div className="space-y-4">
                    <input
                      ref={missionFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleMissionFileUpload}
                      className="hidden"
                    />

                    <div
                      onClick={() => missionFileInputRef.current?.click()}
                      className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/30 hover:bg-indigo-50/60 rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all group"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform">
                        {uploadingMissionImg ? (
                          <Loader2 className="w-7 h-7 animate-spin" />
                        ) : (
                          <UploadCloud className="w-7 h-7" />
                        )}
                      </div>

                      <p className="text-sm font-bold text-slate-800">
                        {uploadingMissionImg
                          ? 'Uploading image from device...'
                          : 'Click to choose image or drag & drop here'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Supports PNG, JPG, JPEG, WebP (Landscape ratio recommended, max 10MB)
                      </p>

                      <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-xs hover:bg-indigo-700 transition">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Select Image from My Device</span>
                      </div>
                    </div>

                    {/* Current image preview details */}
                    <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={missionData.imageUrl}
                          alt="Current preview"
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 shadow-2xs"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 block">
                            Active Image Preview
                          </span>
                          <span className="text-slate-500 text-[11px] truncate max-w-xs sm:max-w-md block mt-0.5">
                            {missionData.imageUrl}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => missionFileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer shadow-2xs shrink-0"
                      >
                        Change Image
                      </button>
                    </div>
                  </div>
                )}

                {/* OPTION 2: IMAGE URL */}
                {missionImageMode === 'url' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Image Direct Web URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={customMissionUrl}
                          onChange={(e) => setCustomMissionUrl(e.target.value)}
                          placeholder="https://images.unsplash.com/... or /your-image.jpg"
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (customMissionUrl.trim()) {
                              setMissionData((prev) => ({
                                ...prev,
                                imageUrl: customMissionUrl.trim(),
                              }));
                              if (onShowToast) onShowToast('Image URL applied to live preview!', 'info');
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
                        >
                          Apply URL
                        </button>
                      </div>
                    </div>

                    {/* Quick Presets */}
                    <div>
                      <span className="block text-xs font-bold text-slate-700 mb-2">
                        Or Pick from Curated Presets:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        {MISSION_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setMissionData((prev) => ({ ...prev, imageUrl: preset.url }));
                              setCustomMissionUrl(preset.url);
                              if (onShowToast) onShowToast(`Selected "${preset.title}"!`, 'info');
                            }}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                              missionData.imageUrl === preset.url
                                ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200 shadow-xs'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt={preset.title}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-2xs"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-800 block truncate">
                                {preset.title}
                              </span>
                              <span className="text-[10px] text-slate-500 block truncate mt-0.5">
                                Click to use
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Alt Text & Section Text Editor */}
              <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Section Text &amp; Accessibility Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Image Alt Text (Screen Readers &amp; SEO)
                    </label>
                    <input
                      type="text"
                      value={missionData.altText}
                      onChange={(e) =>
                        setMissionData({ ...missionData, altText: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Section Eyebrow Badge
                    </label>
                    <input
                      type="text"
                      value={missionData.eyebrow}
                      onChange={(e) =>
                        setMissionData({ ...missionData, eyebrow: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Main Heading / Title
                    </label>
                    <input
                      type="text"
                      value={missionData.title}
                      onChange={(e) =>
                        setMissionData({ ...missionData, title: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Summary Description
                    </label>
                    <textarea
                      rows={3}
                      value={missionData.description1}
                      onChange={(e) =>
                        setMissionData({ ...missionData, description1: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* 3 Metric Cards Editor */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                      3 Highlight Metric Cards
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(missionData.metrics && missionData.metrics.length > 0
                        ? missionData.metrics
                        : DEFAULT_MISSION_DATA.metrics || []
                      ).map((metric, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                        >
                          <input
                            type="text"
                            value={metric.value}
                            onChange={(e) => {
                              const current = [
                                ...(missionData.metrics && missionData.metrics.length > 0
                                  ? missionData.metrics
                                  : DEFAULT_MISSION_DATA.metrics || []),
                              ];
                              current[idx] = { ...current[idx], value: e.target.value };
                              setMissionData({ ...missionData, metrics: current });
                            }}
                            placeholder="e.g. 1,750+"
                            className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                          <input
                            type="text"
                            value={metric.label}
                            onChange={(e) => {
                              const current = [
                                ...(missionData.metrics && missionData.metrics.length > 0
                                  ? missionData.metrics
                                  : DEFAULT_MISSION_DATA.metrics || []),
                              ];
                              current[idx] = { ...current[idx], label: e.target.value };
                              setMissionData({ ...missionData, metrics: current });
                            }}
                            placeholder="e.g. Partner Colleges"
                            className="w-full px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Save button specific for Mission */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Reset Mission section back to defaults?')) {
                        setMissionData(DEFAULT_MISSION_DATA);
                        setCustomMissionUrl(DEFAULT_MISSION_DATA.imageUrl);
                        if (onShowToast) onShowToast('Reset to default mission image & text.', 'info');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold border border-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Defaults</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      try {
                        await saveMissionData(missionData);
                        if (onShowToast) {
                          onShowToast('Mission image & content published successfully!', 'success');
                        }
                      } catch {
                        if (onShowToast) {
                          onShowToast('Failed to save changes. Please try again.', 'error');
                        }
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Publishing...' : 'Save & Publish Mission Section'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
