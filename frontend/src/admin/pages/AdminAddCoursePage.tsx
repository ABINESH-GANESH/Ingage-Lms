import React, { useState, useEffect } from 'react';
import {
  createAdminCourse,
  updateAdminCourse,
  getAdminCourseById,
  publishAdminCourse,
  uploadMediaFile,
} from '../../api/adminApi';
import { getAccessibleImageUrl } from '../../api/authApi';
import { useToast } from '../../components/toast/useToast.js';
import {
  fetchExploreLearningDomains,
  subscribeDomainFlowUpdated,
} from '../../api/domainFlowApi';
import {
  BookOpen,
  ArrowLeft,
  Save,
  CheckCircle2,
  Upload,
  Layers,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export interface AdminAddCoursePageProps {
  courseId?: string | number;
  onNavigate: (path: string) => void;
  onShowToast?: (msg: string) => void;
}

export const AdminAddCoursePage: React.FC<AdminAddCoursePageProps> = ({
  courseId,
  onNavigate,
  onShowToast,
}) => {
  const { showToast } = useToast();
  const isEditing = Boolean(courseId);

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Data Science & AI');
  const [level, setLevel] = useState('Intermediate');
  const [language, setLanguage] = useState('English');
  const [duration, setDuration] = useState('12 hours');
  const [instructor, setInstructor] = useState('InGage Lead Instructor');
  const [thumbnail, setThumbnail] = useState('');
  const [banner, setBanner] = useState('');
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState<number>(1999);
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState<number>(20);

  // Categories list
  const [categories, setCategories] = useState<any[]>([]);
  const [savedCourseId, setSavedCourseId] = useState<number | string | null>(courseId || null);
  const [isManualSlug, setIsManualSlug] = useState(Boolean(courseId));

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Calculate final price automatically
  const calculateFinalPrice = (): number => {
    if (isFree || price <= 0) return 0;
    if (!discountValue || discountValue <= 0) return price;

    if (discountType === 'PERCENTAGE') {
      const discounted = price - price * (discountValue / 100);
      return Math.max(0, Math.round(discounted * 100) / 100);
    } else {
      return Math.max(0, price - discountValue);
    }
  };

  const finalPrice = calculateFinalPrice();

  const generateSlugFromTitle = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isManualSlug) {
      setSlug(generateSlugFromTitle(val));
    }
  };

  const handleSlugChange = (val: string) => {
    setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, ''));
    setIsManualSlug(true);
  };

  const handleResetSlug = () => {
    setIsManualSlug(false);
    setSlug(generateSlugFromTitle(title));
  };

  useEffect(() => {
    let active = true;
    const loadDomains = () => {
      fetchExploreLearningDomains()
        .then((domains) => {
          if (!active) return;
          setCategories(domains.map((name) => ({ id: name, name })));
          if (!courseId && domains.length > 0) {
            setCategory((prev) =>
              prev && domains.some((d) => d.toLowerCase() === prev.trim().toLowerCase())
                ? prev
                : domains[0]
            );
          }
        })
        .catch(() => {});
    };

    loadDomains();
    const unsub = subscribeDomainFlowUpdated(loadDomains);

    if (courseId) {
      getAdminCourseById(courseId)
        .then((data) => {
          setTitle(data.title || '');
          setSlug(data.slug || '');
          setIsManualSlug(Boolean(data.slug));
          setShortDescription(data.shortDescription || '');
          setDescription(data.description || '');
          setCategory(data.category || 'Data Science & AI');
          setLevel(data.level || 'Intermediate');
          setLanguage(data.language || 'English');
          setDuration(data.duration || '12 hours');
          setInstructor(data.instructor || 'InGage Lead Instructor');
          setThumbnail(data.thumbnail || '');
          setBanner(data.banner || '');
          setPrice(data.price || 0);
          setIsFree(data.price === 0);
          if (data.discountType) setDiscountType(data.discountType);
          if (data.discountValue) setDiscountValue(data.discountValue);
          setSavedCourseId(courseId);
        })
        .catch((err) => {
          console.error('Failed to load course details', err);
        });
    }

    return () => {
      active = false;
      unsub();
    };
  }, [courseId]);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'thumbnail' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    e.target.value = '';

    setUploading(true);
    setUploadProgress(`Uploading ${file.name}...`);
    try {
      const res = await uploadMediaFile(file, 'thumbnail');
      if (res && res.url) {
        if (target === 'thumbnail') setThumbnail(res.url);
        else if (target === 'banner') setBanner(res.url);
        if (onShowToast) onShowToast('File uploaded successfully!');
      } else {
        const errorMsg = res?.error || 'Upload failed.';
        if (onShowToast) onShowToast(errorMsg);
      }
    } catch (err: any) {
      console.error(err);
      const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Upload failed.';
      const notify = onShowToast || ((m: string) => showToast(m, { type: 'error' }));
      notify(`Upload error: ${msg}`);
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleSaveDraft = async () => {
    if (!title.trim()) {
      showToast('Please enter a course title.', { type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, any> = {
        title: title.trim(),
        shortDescription: shortDescription || '',
        description: description || '',
        category: category || 'General',
        level: level || 'All Levels',
        language: language || 'English',
        duration: duration || '10 hours',
        instructor: instructor || 'InGage Administrator',
        thumbnail: thumbnail || '',
        banner: banner || '',
        price: isFree ? 0 : Number(price) || 0,
        discountType: isFree ? null : discountType,
        discountValue: isFree ? 0 : Number(discountValue) || 0,
        status: 'DRAFT',
      };
      if (slug.trim()) {
        payload.slug = slug.trim();
      }

      let result;
      if (savedCourseId) {
        result = await updateAdminCourse(savedCourseId, payload);
      } else {
        result = await createAdminCourse(payload);
        const resId = result?.id || result?._id || result?.course?.id || result?.course?._id;
        setSavedCourseId(resId);
      }

      try {
        localStorage.setItem('ingage_curriculum_sync', Date.now().toString());
        window.dispatchEvent(new CustomEvent('ingage_course_published'));
        window.dispatchEvent(new CustomEvent('ingage_curriculum_sync'));
        window.dispatchEvent(new CustomEvent('ingage_career_sync'));
      } catch {}

      if (onShowToast) onShowToast('Course draft saved successfully!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to save draft.';
      if (onShowToast) onShowToast(msg);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setValidationErrors([]);
    const errors: string[] = [];

    if (!title.trim()) errors.push('Course title is required');
    if (!description.trim()) errors.push('Course description is required');
    if (!category.trim()) errors.push('Category is required');
    if (!thumbnail.trim()) errors.push('Course thumbnail is required');
    if (!isFree && (price == null || price <= 0))
      errors.push('Valid price is required for paid courses');

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        shortDescription,
        description,
        category,
        level,
        language,
        duration,
        instructor,
        thumbnail,
        banner,
        price: isFree ? 0 : price,
        discountType: isFree ? null : discountType,
        discountValue: isFree ? 0 : discountValue,
      };

      let activeId = savedCourseId;
      if (activeId) {
        await updateAdminCourse(activeId, payload);
      } else {
        const created = await createAdminCourse(payload);
        activeId = created?.id || created?._id || created?.course?.id || created?.course?._id;
        setSavedCourseId(activeId);
      }

      const res = await publishAdminCourse(activeId!);
      if (res.success) {
        try {
          localStorage.setItem('ingage_curriculum_sync', Date.now().toString());
          window.dispatchEvent(new CustomEvent('ingage_course_published'));
          window.dispatchEvent(new CustomEvent('ingage_curriculum_sync'));
          window.dispatchEvent(new CustomEvent('ingage_career_sync'));
        } catch {}
        if (onShowToast) onShowToast('Course published successfully to public catalog!');
        onNavigate('/admin/courses');
      } else {
        if (onShowToast) onShowToast(res.message || 'Validation failed.');
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || 'Publish failed.';
      if (onShowToast) onShowToast(errMsg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/admin/courses')}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
            title="Back to courses"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isEditing ? 'Edit Course Curriculum & Pricing' : 'Course Creation Studio'}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Configure InGage course details, pricing discounts, and multi-module lesson content.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSaveDraft}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold border border-slate-200 transition-all cursor-pointer shadow-xs"
          >
            <Save className="w-4 h-4" />
            <span>Save Draft</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold transition-all shadow-xs cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Publish Live</span>
          </button>
        </div>
      </div>

      {/* Validation Errors Notice */}
      {validationErrors.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
          <div className="font-bold flex items-center gap-2 text-rose-700">
            <AlertCircle className="w-4 h-4" />
            <span>Cannot publish course. Please address the following issues:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 pl-2 text-rose-700">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Basic Information Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-green-600" />
          1. Basic Course Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Course Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Master Enterprise Python, Docker & Microservices"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Slug (URL identifier)</label>
              <button
                type="button"
                onClick={handleResetSlug}
                className="text-[11px] text-green-700 hover:text-green-800 font-semibold flex items-center gap-1 cursor-pointer"
                title="Auto-generate from title"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Auto-sync</span>
              </button>
            </div>
            <input
              type="text"
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              placeholder="e.g. enterprise-python-docker (auto-generated from title)"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 font-mono placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 cursor-pointer transition"
            >
              {category &&
                !categories.some(
                  (c) => String(c?.name || '').trim().toLowerCase() === category.trim().toLowerCase()
                ) && (
                  <option value={category} hidden>
                    {category}
                  </option>
                )}
              {categories.length > 0 ? (
                categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))
              ) : (
                <option value={category || ''} disabled>
                  Loading domains...
                </option>
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 cursor-pointer transition"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="All Levels">All Levels</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Language</label>
            <input
              type="text"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="e.g. English"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Estimated Duration</label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 14 hours / 6 weeks"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Lead Instructor</label>
            <input
              type="text"
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="Instructor Name"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Short Description</label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Brief 1-2 sentence hook for course cards..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Full Description *</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Comprehensive syllabus, target audience, and prerequisites..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
            />
          </div>

          {/* Thumbnail & Banner Uploaders */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Thumbnail Image (Paste URL or Upload) *</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder="https://... or click Upload to select image"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
              />
              <label className="px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer shrink-0 flex items-center gap-1.5 transition shadow-xs">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'thumbnail')}
                  className="hidden"
                />
              </label>
            </div>
            {thumbnail && (
              <div className="flex items-center gap-3 mt-2">
                <img
                  src={getAccessibleImageUrl(thumbnail)}
                  alt="Thumbnail preview"
                  className="w-24 h-16 object-cover rounded-lg border border-slate-200 shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setThumbnail('')}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                >
                  Remove image
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Course Banner Image (Paste URL or Upload)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={banner}
                onChange={(e) => setBanner(e.target.value)}
                placeholder="Header cover photo URL or click Upload"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
              />
              <label className="px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold cursor-pointer shrink-0 flex items-center gap-1.5 transition shadow-xs">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'banner')}
                  className="hidden"
                />
              </label>
            </div>
            {banner && (
              <div className="flex items-center gap-3 mt-2">
                <img
                  src={getAccessibleImageUrl(banner)}
                  alt="Banner preview"
                  className="w-32 h-16 object-cover rounded-lg border border-slate-200 shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setBanner('')}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                >
                  Remove banner
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pricing & Discount Engine */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-green-600" />
            2. Pricing & Promotional Discount
          </h2>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="w-4 h-4 rounded text-green-600 focus:ring-green-500 border-slate-300"
            />
            <span>Mark as FREE Course</span>
          </label>
        </div>

        {!isFree && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Base Price (₹) *</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Discount Type</label>
              <select
                value={discountType}
                onChange={(e: any) => setDiscountType(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 cursor-pointer transition"
              >
                <option value="PERCENTAGE">PERCENTAGE (%)</option>
                <option value="FIXED_AMOUNT">FIXED AMOUNT (₹)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Discount Value</label>
              <input
                type="number"
                min={0}
                value={discountValue}
                onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value)))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
              />
            </div>
          </div>
        )}

        {/* Live Calculation Preview Banner */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Automatic Price Calculation
            </span>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-600">
                Original Price: <b className="text-slate-900">₹{isFree ? 0 : price}</b>
              </span>
              {!isFree && discountValue > 0 && (
                <span className="text-amber-700 font-medium">
                  Discount: {discountType === 'PERCENTAGE' ? `${discountValue}%` : `₹${discountValue}`}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Student Pays:</span>
            <span className="text-xl font-bold text-green-700">
              {isFree || finalPrice === 0 ? 'FREE' : `₹${finalPrice.toLocaleString()}`}
            </span>
          </div>
        </div>
      </div>

      {/* Course Activities Studio Handoff */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-green-600" />
            3. Course Activities Builder (Lesson • Check Quiz • Completion Badge • Survey)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            After saving course metadata and pricing above, manage ordered activities in the Learning Path Studio.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onNavigate(
              savedCourseId
                ? `/admin/learning-paths?courseId=${encodeURIComponent(String(savedCourseId))}`
                : '/admin/learning-paths'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Open Activity Studio</span>
        </button>
      </div>
    </div>
  );
};
