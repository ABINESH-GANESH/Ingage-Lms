import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Layers,
  Printer,
  X,
} from 'lucide-react';
import {
  getDomainFlowConfig,
  getLocalDomainFlowConfig,
  subscribeDomainFlowUpdated,
} from '../api/domainFlowApi';

interface PaymentSuccessPageProps {
  dataJson?: string;
  onNavigate: (path: string, param?: string) => void;
}

export const PaymentSuccessPage: React.FC<PaymentSuccessPageProps> = ({
  dataJson,
  onNavigate,
}) => {
  const [flowCfg, setFlowCfg] = useState(() => getLocalDomainFlowConfig().steps.detailsPayment);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    getDomainFlowConfig().then((cfg) => setFlowCfg(cfg.steps.detailsPayment));
    return subscribeDomainFlowUpdated((cfg) => setFlowCfg(cfg.steps.detailsPayment));
  }, []);

  let paymentData: any = {};
  try {
    if (dataJson && dataJson.trim().startsWith('{')) {
      paymentData = JSON.parse(dataJson);
    } else {
      const saved = sessionStorage.getItem('ingage_last_payment_success');
      if (saved) paymentData = JSON.parse(saved);
    }
  } catch {
    paymentData = {};
  }

  const courseTitle = paymentData.courseTitle || 'Your Enrolled Course';
  const courseId = paymentData.courseId;
  const careerSlug = paymentData.careerSlug;
  const redirectPath = paymentData.redirectPath;
  const amountPaid = Number(paymentData.amountPaid || 0);
  const modulesCount = Number(paymentData.modulesCount || 0);
  const orderNumber = paymentData.orderNumber || `ORD-${Date.now()}`;
  const paymentNumber = paymentData.paymentNumber || `TXN${String(Date.now()).slice(-6)}`;
  const paymentMethod = paymentData.paymentMethod || (amountPaid === 0 ? 'Free Enrollment' : 'Razorpay');

  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amountPaid);

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const cleanTxnId = String(paymentNumber).replace(/^#/, '');
  const startLearningTarget =
    redirectPath ||
    (careerSlug
      ? `/paths/${careerSlug}`
      : courseId
      ? `/courses/${courseId}/learn`
      : '/my-learning');

  const ctaLabel =
    flowCfg.paymentSuccessCta && flowCfg.paymentSuccessCta !== 'Start Learning'
      ? flowCfg.paymentSuccessCta
      : 'Start Learning Now';

  const handleDownloadReceipt = () => {
    const lines = [
      'INGAGE EDUTECH - PAYMENT RECEIPT',
      '========================================',
      `Status         : PAYMENT & ENROLLMENT VERIFIED`,
      `Course         : ${courseTitle}`,
      `Amount Paid    : ${amountPaid === 0 ? 'Free (INR 0)' : formattedAmount}`,
      `Payment Method : ${paymentMethod}`,
      `Transaction ID : #${cleanTxnId}`,
      `Order ID       : ${orderNumber}`,
      `Date & Time    : ${formattedDate}`,
      '========================================',
      'Thank you for learning with InGage EduTech.',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `InGage-Receipt-${cleanTxnId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECF4F4] via-[#F3F8F8] to-[#E6F1F0] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-[540px] w-full bg-white rounded-[24px] border border-slate-200/80 shadow-[0_24px_65px_-15px_rgba(15,23,42,0.16)] p-6 sm:p-8 relative overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        {/* Soft Mint Ambient Highlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-teal-100/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-emerald-100/35 blur-3xl"
        />

        {/* Top Bar: InGage EduTech Logo + Close Button */}
        <div className="relative flex items-start justify-between gap-4">
          <img
            src="/ingage-logo.png"
            alt="InGage EduTech"
            className="h-9 sm:h-11 w-auto object-contain"
          />
          <button
            type="button"
            onClick={() => onNavigate('/my-learning')}
            aria-label="Close payment confirmation"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Celebratory Header + Confetti Accents */}
        <div className="relative mt-6">
          {/* Confetti Accents */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 110"
            className="pointer-events-none hidden sm:block absolute -top-6 right-4 w-40 h-28 select-none"
            fill="none"
          >
            <rect x="44" y="16" width="8" height="8" rx="1.5" transform="rotate(24 44 16)" fill="#58A65C" />
            <circle cx="96" cy="20" r="3.5" fill="#F2994A" />
            <rect x="130" y="34" width="9" height="9" rx="1.5" transform="rotate(-18 130 34)" fill="#78C257" />
            <path d="M58 58C64 46 66 36 56 26" stroke="#2D9C8E" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M76 54C88 52 94 42 88 30C82 22 94 14 104 20" stroke="#1F7A70" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M104 68C112 62 122 64 128 70" stroke="#D9A84E" strokeWidth="5" strokeLinecap="round" />
            <rect x="26" y="48" width="6" height="6" rx="1" transform="rotate(40 26 48)" fill="#E05252" />
            <rect x="136" y="74" width="7" height="7" rx="1" transform="rotate(35 136 74)" fill="#2D9C8E" />
            <circle cx="72" cy="82" r="3" fill="#43A047" />
          </svg>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5F6F4] border border-[#C6ECE7] text-[#0F766E] text-[11px] font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5 fill-[#0F766E] text-white shrink-0" />
            <span>Payment &amp; Enrollment Verified</span>
          </div>

          <h1 className="text-2xl sm:text-[34px] font-extrabold text-[#0F172A] tracking-tight leading-tight mt-3">
            {flowCfg.paymentSuccessTitle || 'Payment Successful!'}
          </h1>
          <p className="text-slate-600 text-sm sm:text-[15px] mt-1.5">
            {flowCfg.paymentSuccessMessage || 'You are now actively enrolled in your course.'}
          </p>
        </div>

        {/* Enrolled Course Box */}
        <div className="relative mt-6 rounded-2xl bg-[#EEF8F8] border border-[#C7E7E5] p-4 sm:p-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F766E] text-white text-[11px] font-bold uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Enrolled Course</span>
          </div>

          <h2 className="text-xl sm:text-[22px] font-extrabold text-[#0F172A] mt-3 leading-snug">
            {courseTitle}
          </h2>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-slate-600 font-medium">
            <span className="inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              {modulesCount > 0 ? `${modulesCount} Modules` : 'Full Curriculum'}
            </span>
            <span className="text-slate-300">•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              Lifetime Access
            </span>
            <span className="text-slate-300">•</span>
            <span className="inline-flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-slate-700 shrink-0" />
              Certificate Included
            </span>
            <span className="text-slate-300">•</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              Starts Today
            </span>
          </div>
        </div>

        {/* Divider */}
        <div className="relative my-5 border-t border-slate-200/80" />

        {/* Amount Paid & Transaction Row */}
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-[#0F172A] font-bold text-sm sm:text-base pt-0.5">
            <CreditCard className="w-4 h-4 text-slate-600 shrink-0" />
            <span>Amount Paid</span>
          </div>

          <div className="text-right ml-auto">
            <div className="text-2xl sm:text-[28px] font-extrabold text-[#0F766E] tracking-tight leading-none">
              {amountPaid === 0 ? 'Free' : formattedAmount}
            </div>
            <div className="mt-2 inline-flex flex-wrap items-center justify-end gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-500 text-[11px] font-medium">
              <span>Transaction ID: #{cleanTxnId}</span>
              <span>•</span>
              <span>{amountPaid === 0 ? 'Free Enrollment' : `Paid via ${paymentMethod}`}</span>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="relative mt-7 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowReceiptModal(true)}
            className="px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F172A] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>View Receipt</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(startLearningTarget)}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0D7A6F] to-[#12A184] hover:from-[#0B665D] hover:to-[#0E8D73] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-teal-900/15 transition-all cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Receipt Preview Modal */}
      {showReceiptModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReceiptModal(false);
          }}
        >
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E5F6F4] text-[#0F766E] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">Payment Receipt</h3>
                  <p className="text-xs text-slate-500">InGage EduTech Verified Invoice</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                aria-label="Close receipt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Course</span>
                <span className="font-bold text-[#0F172A] text-right">{courseTitle}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-extrabold text-[#0F766E]">
                  {amountPaid === 0 ? 'Free' : formattedAmount}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Transaction ID</span>
                <span className="font-mono text-slate-800 font-semibold">#{cleanTxnId}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Order ID</span>
                <span className="font-mono text-slate-800 font-semibold">{orderNumber}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Payment Method</span>
                <span className="text-slate-800 font-medium">{paymentMethod}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Date &amp; Time</span>
                <span className="text-slate-800 font-medium">{formattedDate}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('/payments')}
                className="text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
              >
                View Payment History
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  className="px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5C55] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
