import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Briefcase,
  Building2,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useToast } from '../components/toast/useToast';
import { getCourses } from '../api/courseApi';
import { getLearningPaths } from '../api/learningWorkflowApi';
import { uploadToCloudinary } from '../services/cloudinaryService';
import { API_BASE_URL } from '../utils/apiBase';

interface ContactPageProps {
  onNavigate?: (path: string) => void;
}

const ENQUIRY_CATEGORIES = [
  'Course Enquiry',
  'Course Enrollment',
  'Career Development Programs',
  'Corporate Training',
  'Campus CoE / Institutional Partnership',
  'Internship Opportunities',
  'Instructor / Training Partnership',
  'Technical Support',
  'General Enquiry',
];

const ROLE_OPTIONS = [
  'Student',
  'Working Professional',
  'College / University Representative',
  'HR / Corporate Representative',
  'Instructor',
  'Other',
];

const PARTICIPANT_OPTIONS = ['Individual', '1–10', '11–50', '51–100', '100+'];

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'USA / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
];

const HERO_METRICS = [
  { label: '< 24h Guaranteed Response', dotColor: 'bg-[#8DB600]' },
  { label: '1,750+ Partner Colleges', dotColor: 'bg-sky-400' },
  { label: '75+ CoE Labs Built', dotColor: 'bg-[#8DB600]' },
  { label: '10,000+ Placements/Yr', dotColor: 'bg-sky-400' },
];

const FAQ_ITEMS = [
  {
    q: 'How soon will the InGage academic team respond to our enquiry?',
    a: 'Our institutional enablement team reviews all incoming requests continuously during working hours (Monday – Saturday, 9:00 AM – 6:30 PM IST) and guarantees a direct response within 24 business hours.',
  },
  {
    q: 'Can our college schedule an on-campus demonstration of the CoE Lab?',
    a: 'Yes. Select "Campus CoE / Institutional Partnership" in the enquiry form and share your institution details. Our engineering team will coordinate a live demonstration of AR/VR, AI, and robotics setups.',
  },
  {
    q: 'Are official Google Career Certificate exam vouchers included in institutional tie-ups?',
    a: 'Yes. Official Google Career Certificate tracks and verified examination vouchers can be bundled into institutional MoUs alongside faculty immersion bootcamps and LMS student seats.',
  },
  {
    q: 'What documents can we attach with our enquiry?',
    a: 'You can attach PDF, DOC, DOCX, JPG, or PNG supporting documents (such as MoU drafts, training proposals, or cohort briefs) directly inside the enquiry form.',
  },
  {
    q: 'Where is InGage EduTech headquartered, and can we visit in person?',
    a: 'Our Corporate Office is located at KG360 Degree IT Park, 7th Floor, A-1 Block, Plot No. 231/1, MGR Salai, Perungudi, Chennai, Tamil Nadu 600096. Visits are welcome Monday – Saturday, 9:00 AM – 6:30 PM IST.',
  },
];

const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const MAPS_DIRECTIONS_URL =
  'https://www.google.com/maps/search/?api=1&query=KG+360+Degrees+Perungudi+Chennai+600096';

const MAPS_EMBED_URL =
  'https://www.google.com/maps?q=KG+360+Degrees+Perungudi+Chennai+600096&output=embed';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ContactPage: React.FC<ContactPageProps> = () => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  const [courseOptions, setCourseOptions] = useState<string[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadingFile, setUploadingFile] = useState<boolean>(false);
  const [uploadedAttachmentUrl, setUploadedAttachmentUrl] = useState<string>('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    enquiryCategory: 'Course Enquiry',
    fullName: '',
    email: '',
    countryCode: '+91',
    phone: '',
    roleType: 'Student',
    organization: '',
    interestedCourse: '',
    participants: '',
    message: '',
  });

  // Dynamically load real available InGage LMS courses and career programs
  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setCoursesLoading(true);
      try {
        const [coursesRes, pathsRes] = await Promise.allSettled([
          getCourses(),
          getLearningPaths(),
        ]);

        const titles = new Set<string>();
        if (coursesRes.status === 'fulfilled') {
          const raw = coursesRes.value as any;
          const list = Array.isArray(raw) ? raw : Array.isArray(raw?.courses) ? raw.courses : [];
          for (const c of list) {
            if (c?.title && String(c.title).trim()) {
              titles.add(String(c.title).trim());
            }
          }
        }
        if (pathsRes.status === 'fulfilled' && Array.isArray(pathsRes.value)) {
          for (const p of pathsRes.value) {
            if (p?.title && String(p.title).trim()) {
              titles.add(String(p.title).trim());
            }
          }
        }

        if (active) {
          setCourseOptions(Array.from(titles).sort((a, b) => a.localeCompare(b)));
        }
      } catch {
        // Keep empty list cleanly if unreachable
      } finally {
        if (active) setCoursesLoading(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      showToast('Unsupported file format. Please upload PDF, DOC, DOCX, JPG, or PNG.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      showToast('File size exceeds the 10 MB limit. Please choose a smaller file.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setSelectedFile(file);
    setUploadProgress(0);
    setUploadedAttachmentUrl('');
    setUploadingFile(true);

    try {
      const result = await uploadToCloudinary(file, {
        folder: 'ingage_lms/enquiries',
        resourceType: 'auto',
        onProgress: (pct) => setUploadProgress(pct),
      });
      setUploadedAttachmentUrl(result.secure_url || result.url || '');
      setUploadProgress(100);
      showToast('Your file has been uploaded successfully.', 'success');
    } catch {
      setSelectedFile(null);
      setUploadProgress(0);
      setUploadedAttachmentUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      showToast('Unable to upload your file. Please try again.', 'error');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadedAttachmentUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    const digits = formData.phone.replace(/\D/g, '');
    if (!digits || digits.length < 7 || digits.length > 15) {
      nextErrors.phone = 'Please enter a valid phone number (7–15 digits).';
    }
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      nextErrors.message = 'Please enter your message or requirements (at least 10 characters).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploadingFile) return;

    if (!validateForm()) {
      showToast('Please review the highlighted fields and try again.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/contact`, {
        enquiryCategory: formData.enquiryCategory,
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        countryCode: formData.countryCode,
        phone: formData.phone.trim(),
        roleType: formData.roleType,
        organization: formData.organization.trim(),
        interestedCourse: formData.interestedCourse,
        participants: formData.participants,
        message: formData.message.trim(),
        attachmentUrl: uploadedAttachmentUrl,
        attachmentName: selectedFile?.name || '',
        attachmentSize: selectedFile?.size || 0,
      });

      if (res.data?.success) {
        showToast(
          'Thank you for contacting InGage! Your enquiry has been submitted successfully. Our team will get back to you.',
          'success'
        );
        setFormData({
          enquiryCategory: 'Course Enquiry',
          fullName: '',
          email: '',
          countryCode: '+91',
          phone: '',
          roleType: 'Student',
          organization: '',
          interestedCourse: '',
          participants: '',
          message: '',
        });
        setErrors({});
        handleRemoveFile();
      } else {
        showToast('Unable to submit your enquiry. Please try again.', 'error');
      }
    } catch {
      showToast('Unable to submit your enquiry. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D]">
      {/* 1. HERO BANNER (Full-bleed behind floating navbar, 580px height on desktop) */}
      <section className="relative bg-[#0B1B3B] text-white -mt-[64px] sm:-mt-[74px] lg:-mt-[78px] pt-[76px] sm:pt-[86px] lg:pt-[90px] pb-10 min-h-[440px] lg:h-[580px] flex items-center justify-center border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 border border-[#8DB600]/40 text-[11px] font-mono font-semibold uppercase tracking-widest text-[#C5E86C]">
            INGAGE EDUTECH &bull; CONTACT &amp; ENQUIRY PORTAL
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Let&apos;s Build the Future of{' '}
            <span className="text-[#8DB600]">Learning</span>{' '}
            <span className="text-sky-400">Together</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Have questions about our courses, career development programs, corporate training, or
            Campus CoE partnerships? Reach out to our team for personalized guidance.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {HERO_METRICS.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.07] border border-white/15 text-xs font-semibold text-white"
              >
                <span className={`w-2 h-2 rounded-full ${item.dotColor}`} />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. TWO-COLUMN CONTACT INFORMATION & ENQUIRY FORM */}
      <section className="py-5 sm:py-6 border-b border-slate-200 bg-[#F5F7FA]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT SECTION – CONTACT INFORMATION */}
            <div className="lg:col-span-4 flex">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between w-full space-y-3">
                <div>
                  <span className="inline-block text-[10px] font-mono font-semibold uppercase tracking-wider text-[#143B7D] bg-[#EEF4FF] px-2.5 py-0.5 rounded-full mb-2">
                    Contact Information
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-[#172B4D] tracking-tight">
                    Connect With InGage
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Have questions about our learning programs, career development opportunities, or
                    institutional partnerships? Our team is here to help you.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {/* 1. General Enquiries */}
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-slate-200 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-[#143B7D] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#172B4D]">General Enquiries</h3>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        General questions &amp; learner support
                      </p>
                      <a
                        href="mailto:info@ingageedutech.com"
                        className="inline-block text-xs font-semibold text-[#143B7D] hover:underline mt-0.5 break-all"
                      >
                        info@ingageedutech.com
                      </a>
                    </div>
                  </div>

                  {/* 2. Admissions & Course Enquiries */}
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-slate-200 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#F4FBE8] text-[#5B7A00] flex items-center justify-center shrink-0">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#172B4D]">
                        Admissions &amp; Course Enquiries
                      </h3>
                      <a
                        href="tel:+919941656492"
                        className="flex items-center gap-1 text-xs font-semibold text-[#172B4D] hover:text-[#143B7D] mt-0.5"
                      >
                        <Phone className="w-3 h-3 text-[#8DB600]" />
                        <span>+91 99416 56492</span>
                      </a>
                      <a
                        href="mailto:info@ingageedutech.com"
                        className="block text-[11px] font-medium text-[#143B7D] hover:underline"
                      >
                        info@ingageedutech.com
                      </a>
                    </div>
                  </div>

                  {/* 3. Training & Partnerships */}
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-slate-200 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-[#143B7D] flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#172B4D]">
                        Training &amp; Partnerships
                      </h3>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        Corporate upskilling, institutional tie-ups &amp; Campus CoE labs.
                      </p>
                      <p className="text-[11px] font-semibold text-[#143B7D] mt-0.5">
                        info@ingageedutech.com &bull; +91 99416 56492
                      </p>
                    </div>
                  </div>

                  {/* 4. Office Hours */}
                  <div className="p-3 rounded-xl bg-[#F5F7FA] border border-slate-200 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#F4FBE8] text-[#5B7A00] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#172B4D]">Office Hours</h3>
                      <p className="text-xs font-semibold text-[#172B4D] mt-0.5">
                        Monday – Saturday, 9:00 AM – 6:30 PM IST
                      </p>
                      <p className="text-[11px] text-slate-500">
                        KG360 Degree IT Park, Perungudi, Chennai 600096
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SECTION – ENQUIRY FORM */}
            <div className="lg:col-span-8 flex">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 w-full"
              >
                <div className="border-b border-slate-100 pb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-[#172B4D] tracking-tight">
                      Send an Enquiry
                    </h2>
                    <p className="text-xs text-slate-600">
                      Tell us what you&apos;re looking for, and our team will get back to you with
                      the right information.
                    </p>
                  </div>
                </div>

                {/* Row 1: Enquiry Category, Full Name, Email */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="enquiryCategory"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Enquiry Category *
                    </label>
                    <select
                      id="enquiryCategory"
                      value={formData.enquiryCategory}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, enquiryCategory: e.target.value }))
                      }
                      className="ingage-input h-9 px-2.5 text-xs"
                    >
                      {ENQUIRY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Full Name *
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, fullName: e.target.value }));
                        if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      placeholder="Enter your full name"
                      className={`ingage-input h-9 px-3 text-xs ${
                        errors.fullName ? 'border-rose-400' : ''
                      }`}
                    />
                    {errors.fullName && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Email Address *
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, email: e.target.value }));
                        if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      placeholder="Enter your email address"
                      className={`ingage-input h-9 px-3 text-xs ${
                        errors.email ? 'border-rose-400' : ''
                      }`}
                    />
                    {errors.email && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">{errors.email}</p>
                    )}
                  </div>
                </div>

                {/* Row 2: Phone Number (+91 + Input), I Am A, Institution */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Phone Number *
                    </label>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label="Country code"
                        value={formData.countryCode}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, countryCode: e.target.value }))
                        }
                        className="h-9 px-2 w-20 shrink-0 rounded-xl border border-slate-300 bg-white text-xs text-[#172B4D] focus:outline-none focus:border-[#143B7D] focus:ring-2 focus:ring-[#143B7D]/15"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                      <input
                        id="phone"
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, phone: e.target.value }));
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                        }}
                        placeholder="99416 56492"
                        className={`h-9 px-3 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white text-xs text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#143B7D] focus:ring-2 focus:ring-[#143B7D]/15 ${
                          errors.phone ? 'border-rose-400' : ''
                        }`}
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="roleType"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      I Am A *
                    </label>
                    <select
                      id="roleType"
                      value={formData.roleType}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, roleType: e.target.value }))
                      }
                      className="ingage-input h-9 px-2.5 text-xs"
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="organization"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Institution / Organization
                    </label>
                    <input
                      id="organization"
                      type="text"
                      value={formData.organization}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, organization: e.target.value }))
                      }
                      placeholder="College, university, or company"
                      className="ingage-input h-9 px-3 text-xs"
                    />
                  </div>
                </div>

                {/* Row 3: Interested Course / Program & Number of Participants */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="interestedCourse"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Interested Course / Program
                    </label>
                    <select
                      id="interestedCourse"
                      value={formData.interestedCourse}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, interestedCourse: e.target.value }))
                      }
                      disabled={coursesLoading}
                      className="ingage-input h-9 px-2.5 text-xs"
                    >
                      <option value="">
                        {coursesLoading
                          ? 'Loading available courses...'
                          : 'Select a course or program (optional)'}
                      </option>
                      {courseOptions.map((title) => (
                        <option key={title} value={title}>
                          {title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="participants"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Number of Participants (Optional)
                    </label>
                    <select
                      id="participants"
                      value={formData.participants}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, participants: e.target.value }))
                      }
                      className="ingage-input h-9 px-2.5 text-xs"
                    >
                      <option value="">Select participant count</option>
                      {PARTICIPANT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row 4: Message & Requirements + Compact Attachment Upload */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                  <div className="sm:col-span-7">
                    <label
                      htmlFor="message"
                      className="block text-[11px] font-semibold text-[#172B4D] mb-1"
                    >
                      Message &amp; Requirements *
                    </label>
                    <textarea
                      id="message"
                      rows={3}
                      required
                      value={formData.message}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, message: e.target.value }));
                        if (errors.message) setErrors((prev) => ({ ...prev, message: '' }));
                      }}
                      placeholder="Tell us about your learning goals, course requirements, training needs, or partnership interests..."
                      className={`ingage-input p-2.5 text-xs ${errors.message ? 'border-rose-400' : ''}`}
                    />
                    {errors.message && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">{errors.message}</p>
                    )}
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-[#172B4D] mb-1">
                      Upload Supporting Documents (Optional)
                    </label>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="contact-file-upload"
                    />

                    {!selectedFile ? (
                      <label
                        htmlFor="contact-file-upload"
                        className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-[#F5F7FA] hover:bg-slate-100/80 hover:border-[#143B7D]/45 px-3 py-3.5 text-center transition-colors cursor-pointer min-h-[78px]"
                      >
                        <UploadCloud className="w-5 h-5 text-[#143B7D]" />
                        <span className="text-[11px] font-semibold text-[#172B4D]">
                          Upload requirements or proposal
                        </span>
                        <span className="text-[10px] text-slate-500">
                          PDF, DOC, DOCX, JPG, PNG (Max 10 MB)
                        </span>
                      </label>
                    ) : (
                      <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-2.5 space-y-1.5 min-h-[78px] flex flex-col justify-center">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-[#EEF4FF] text-[#143B7D] flex items-center justify-center shrink-0">
                              {uploadingFile ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <FileText className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-[#172B4D] truncate">
                                {selectedFile.name}
                              </p>
                              <p className="text-[10px] text-slate-500 font-mono">
                                {formatBytes(selectedFile.size)}
                                {uploadingFile
                                  ? ` • ${uploadProgress}%`
                                  : uploadedAttachmentUrl
                                  ? ' • Uploaded'
                                  : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <label
                              htmlFor="contact-file-upload"
                              className="text-[11px] font-semibold text-[#143B7D] hover:underline cursor-pointer"
                            >
                              Replace
                            </label>
                            <button
                              type="button"
                              onClick={handleRemoveFile}
                              aria-label="Remove uploaded file"
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {uploadingFile && (
                          <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#8DB600] transition-all duration-200"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-1 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={submitting || uploadingFile}
                    className="ingage-btn-primary px-5 py-2.5 text-xs sm:text-sm cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Submit Enquiry</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CAMPUS HEADQUARTERS & MAP */}
      <section className="py-12 sm:py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#5B7A00]">
              <MapPin className="w-3.5 h-3.5" />
              CAMPUS HEADQUARTERS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#172B4D] tracking-tight">
              InGage EduTech Corporate Office
            </h2>
            <div className="text-sm text-slate-600 space-y-0.5">
              <p className="font-bold text-[#172B4D]">InGage Technologies Private Limited</p>
              <p>
                KG360 Degree, 7th Floor, A-1 Block, Plot No. 231/1, MGR Salai, Perungudi, Chennai,
                Tamil Nadu 600096, India
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F4FBE8] border border-[#8DB600]/30 text-xs font-medium text-[#5B7A00]">
              <Building2 className="w-3.5 h-3.5" />
              <span>Located at KG 360 Degree IT Park, OMR Perungudi Tech Corridor</span>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-slate-200">
                <Clock className="w-4 h-4 text-[#143B7D] shrink-0" />
                <div>
                  <span className="block text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-500">
                    WORKING HOURS
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#172B4D]">
                    Monday – Saturday, 9:00 AM – 6:30 PM IST
                  </span>
                </div>
              </div>

              <a
                href={MAPS_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#8DB600] hover:bg-[#7CA800] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
              >
                <span>Get Driving Directions</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-white">
            {/* Left Executive Hub Visual */}
            <div className="lg:col-span-5 relative min-h-[300px] sm:min-h-[360px] bg-[#0F2347]">
              <img
                src="/about-ingage-hero.jpg"
                alt="InGage EduTech Executive Collaboration Hub"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <span className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-[#8DB600]">
                  KG 360 IT PARK &bull; 7TH FLOOR
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">Executive Collaboration Hub</h3>
              </div>
            </div>

            {/* Right Interactive Google Map */}
            <div className="lg:col-span-7 min-h-[320px] sm:min-h-[360px] bg-slate-100">
              <iframe
                title="InGage EduTech Corporate Office Location Map"
                src={MAPS_EMBED_URL}
                className="w-full h-full min-h-[320px] sm:min-h-[360px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. FREQUENTLY ASKED QUESTIONS */}
      <section className="py-12 sm:py-16 bg-[#F5F7FA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-3">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#F4FBE8] border border-[#8DB600]/35 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#143B7D]">
              FREQUENTLY ASKED QUESTIONS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#172B4D] tracking-tight">
              Everything You Need to Know
            </h2>
            <p className="text-sm text-slate-600">
              Have questions about partnering with InGage? Here are the most common answers.
            </p>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className={`bg-white rounded-2xl border transition-colors shadow-2xs ${
                    isOpen ? 'border-[#143B7D]' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#172B4D]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#143B7D] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-1 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactPage;
