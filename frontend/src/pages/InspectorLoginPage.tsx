import React, { useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, ShieldAlert } from 'lucide-react';
import { loginPrivilegedApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { SuccessModal } from '../components/SuccessModal';

interface InspectorLoginPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorLoginPage({ onNavigate, onShowToast }: InspectorLoginPageProps) {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successUserName, setSuccessUserName] = useState<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim()) {
      setErrorMessage('Please enter your authorized Inspector username');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password');
      return;
    }

    try {
      setLoading(true);
      const res = await loginPrivilegedApi({
        username: username.trim(),
        password,
        expectedRole: 'inspector',
      });

      if (res.token && res.role?.toLowerCase() === 'inspector') {
        const userProfile = {
          id: res.userId || 'inspector',
          userId: res.userId || 'inspector',
          name: res.name || 'Inspector',
          email: res.email || 'inspector@ingageedutech.com',
          role: 'INSPECTOR',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(res.name || 'Inspector')}`,
        };

        try {
          localStorage.setItem('ingage_token', res.token);
          localStorage.setItem('ingage_role', 'inspector');
          localStorage.setItem('ingage_user', JSON.stringify(userProfile));
        } catch {
          // ignore storage quota error
        }

        login(res.token, userProfile);
        if (onShowToast) {
          onShowToast(
            `Welcome back, ${userProfile.name || 'Inspector'}! You have successfully signed in.`,
            'success'
          );
        }
        setSuccessUserName(userProfile.name);
        redirectTimerRef.current = setTimeout(() => {
          onNavigate('/inspector/dashboard');
        }, 1800);
      } else {
        setErrorMessage(res.message || 'Authentication failed: unauthorized role');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Invalid username or password';
      setErrorMessage(msg);
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        {/* Portal Header Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF4FF] border border-[#143B7D]/20 flex items-center justify-center shadow-xs mb-4">
            <ClipboardCheck className="w-7 h-7 text-[#143B7D]" />
          </div>
          <span className="text-[11px] font-mono tracking-widest uppercase font-semibold text-[#5B7A00] bg-[#F4FBE8] border border-[#8DB600]/30 px-3 py-1 rounded-full mb-2">
            Quality &amp; Audit Portal
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#172B4D] tracking-tight">
            Inspector Gateway
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with authorized inspector credentials to audit courses, verify quality, and submit reports.
          </p>
        </div>

        {/* Login Card */}
        <div className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Input */}
            <div>
              <label className="block text-xs font-semibold text-[#172B4D] uppercase tracking-wider mb-2">
                Inspector Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter assigned inspector username"
                  autoComplete="username"
                  autoFocus
                  required
                  className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#172B4D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#143B7D]/20 focus:border-[#143B7D] transition-all"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-[#172B4D] uppercase tracking-wider">
                  Inspector Password
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-11 py-2.5 text-sm text-[#172B4D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#143B7D]/20 focus:border-[#143B7D] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#172B4D] cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-white bg-[#143B7D] hover:bg-[#0D2854] transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In as Quality Inspector</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Security Banner */}
          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldAlert className="w-3.5 h-3.5 text-[#8DB600]" />
            <span>Authorized Quality Audit Personnel Only</span>
          </div>
        </div>

        {/* Back link */}
        <div className="mt-6 text-center">
          <button
            onClick={() => onNavigate('/')}
            className="text-xs font-medium text-slate-600 hover:text-[#143B7D] transition-colors cursor-pointer"
          >
            ← Back to Public Website
          </button>
        </div>
      </div>

      <SuccessModal
        isOpen={Boolean(successUserName)}
        title={`Welcome back, ${successUserName || 'Inspector'}!`}
        subtitle="Signed in as Quality Inspector"
        successTitle="Sign In Successful"
        message="Redirecting you to your Quality & Audit Studio..."
        userName={successUserName || undefined}
        provider="inspector"
        onClose={() => {
          if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
          setSuccessUserName(null);
          onNavigate('/inspector/dashboard');
        }}
      />
    </div>
  );
}

