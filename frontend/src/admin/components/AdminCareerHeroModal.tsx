import React, { useState, useEffect } from 'react';
import { X, Check, RotateCcw, Sparkles, Users, Briefcase, Star, Palette } from 'lucide-react';
import {
  CareerHeroData,
  DEFAULT_CAREER_HERO_DATA,
  getCareerHeroData,
  saveCareerHeroData,
  resetCareerHeroData,
} from '../../api/careerHeroApi';

interface AdminCareerHeroModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const COLOR_PRESETS = [
  { label: 'Apple Green (Default)', hex: '#8DB600' },
  { label: 'Deep InGage Navy', hex: '#143B7D' },
  { label: 'Royal Purple', hex: '#6941E8' },
  { label: 'Slate Dark', hex: '#0F172A' },
  { label: 'Emerald Green', hex: '#059669' },
  { label: 'Ocean Teal', hex: '#0D9488' },
  { label: 'Warm Indigo', hex: '#4338CA' },
];

export const AdminCareerHeroModal: React.FC<AdminCareerHeroModalProps> = ({
  isOpen,
  onClose,
  onShowToast,
}) => {
  const [formData, setFormData] = useState<CareerHeroData>(DEFAULT_CAREER_HERO_DATA);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      getCareerHeroData()
        .then((data) => {
          setFormData(data);
        })
        .catch(() => {
          setFormData(DEFAULT_CAREER_HERO_DATA);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof CareerHeroData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      onShowToast?.('Title is required for the Career Paths hero section.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveCareerHeroData(formData);
      onShowToast?.('Explore Career Paths hero section updated successfully!', 'success');
      onClose();
    } catch (err) {
      console.error('Failed to save career hero data:', err);
      onShowToast?.('Failed to save changes. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (window.confirm('Reset this section back to default content and color (#8DB600)?')) {
      setSaving(true);
      try {
        const def = await resetCareerHeroData();
        setFormData(def);
        onShowToast?.('Reset hero banner to default settings.', 'info');
      } catch (err) {
        console.error('Reset error:', err);
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 border border-green-200 flex items-center justify-center text-green-700">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Edit Career Paths Hero Section
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize the headline, description, background color, and stat cards on the public page.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Live Preview Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Live Preview (Real-Time)
              </span>
              <span className="text-[11px] text-slate-400">Updates live as you type</span>
            </div>

            <div
              style={{ backgroundColor: formData.bgColor || '#8DB600' }}
              className="rounded-2xl p-5 sm:p-7 text-white shadow-md transition-colors duration-200"
            >
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                {formData.title || 'Explore Career Paths'}
              </h3>
              <p className="mt-1.5 text-white/90 text-xs sm:text-sm max-w-2xl leading-relaxed">
                {formData.subtitle || 'Discover in-demand careers with structured learning paths.'}
              </p>

              {/* 3 Live Preview Stat Cards */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-black">{formData.stat1Value || '50,000+'}</div>
                    <div className="text-[11px] text-white/90">{formData.stat1Label || 'Active Learners'}</div>
                  </div>
                </div>

                <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-black">{formData.stat2Value || '180,000+'}</div>
                    <div className="text-[11px] text-white/90">{formData.stat2Label || 'Job Openings'}</div>
                  </div>
                </div>

                <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                    <Star className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-black">{formData.stat3Value || '4.8/5'}</div>
                    <div className="text-[11px] text-white/90">{formData.stat3Label || 'Average Rating'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Form Fields: Content & Styling */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            {/* Title */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Section Title / Headline</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="e.g. Explore Career Paths"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all"
              />
            </div>

            {/* Subtitle */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Description / Subtitle</label>
              <textarea
                rows={3}
                value={formData.subtitle}
                onChange={(e) => handleChange('subtitle', e.target.value)}
                placeholder="Enter a brief summary encouraging learners to browse career tracks..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all resize-y"
              />
            </div>

            {/* Background Color Picker & Presets */}
            <div className="md:col-span-2 space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <label className="text-xs font-semibold text-slate-700 block">
                Header Background Color
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                  <input
                    type="color"
                    value={formData.bgColor}
                    onChange={(e) => handleChange('bgColor', e.target.value)}
                    className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0 bg-transparent"
                  />
                  <input
                    type="text"
                    value={formData.bgColor}
                    onChange={(e) => handleChange('bgColor', e.target.value)}
                    placeholder="#8DB600"
                    className="w-24 text-xs font-mono uppercase font-semibold text-slate-800 focus:outline-none"
                  />
                </div>

                {/* Preset Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => handleChange('bgColor', preset.hex)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                        formData.bgColor?.toLowerCase() === preset.hex.toLowerCase()
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Stat Card 1: Active Learners */}
            <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-green-600" />
                Stat Card 1 (Learners)
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Metric Value</span>
                  <input
                    type="text"
                    value={formData.stat1Value}
                    onChange={(e) => handleChange('stat1Value', e.target.value)}
                    placeholder="e.g. 50,000+"
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-green-600"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Metric Label</span>
                  <input
                    type="text"
                    value={formData.stat1Label}
                    onChange={(e) => handleChange('stat1Label', e.target.value)}
                    placeholder="e.g. Active Learners"
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-normal text-slate-700 focus:outline-none focus:border-green-600"
                  />
                </div>
              </div>
            </div>

            {/* Stat Card 2: Job Openings */}
            <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                Stat Card 2 (Job Openings)
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Metric Value</span>
                  <input
                    type="text"
                    value={formData.stat2Value}
                    onChange={(e) => handleChange('stat2Value', e.target.value)}
                    placeholder="e.g. 180,000+"
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-green-600"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Metric Label</span>
                  <input
                    type="text"
                    value={formData.stat2Label}
                    onChange={(e) => handleChange('stat2Label', e.target.value)}
                    placeholder="e.g. Job Openings"
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-normal text-slate-700 focus:outline-none focus:border-green-600"
                  />
                </div>
              </div>
            </div>

            {/* Stat Card 3: Rating */}
            <div className="md:col-span-2 space-y-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                Stat Card 3 (Rating)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Metric Value</span>
                  <input
                    type="text"
                    value={formData.stat3Value}
                    onChange={(e) => handleChange('stat3Value', e.target.value)}
                    placeholder="e.g. 4.8/5"
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-green-600"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-medium">Metric Label</span>
                  <input
                    type="text"
                    value={formData.stat3Label}
                    onChange={(e) => handleChange('stat3Label', e.target.value)}
                    placeholder="e.g. Average Rating"
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-normal text-slate-700 focus:outline-none focus:border-green-600"
                  />
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Modal Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-green-600 hover:bg-green-700 shadow-md shadow-green-600/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
