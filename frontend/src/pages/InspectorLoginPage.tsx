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
        if (onShowToast) onShowToast(`Welcome, ${res.name || 'Inspector'}! Quality portal access granted.`, 'success');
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
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient accents */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        {/* Portal Header Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-amber-500/30 flex items-center justify-center shadow-lg shadow-amber-500/10 mb-4">
            <ClipboardCheck className="w-8 h-8 text-amber-400" />
          </div>
          <span className="text-[11px] font-mono tracking-widest uppercase font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full mb-2">
            Quality &amp; Audit Portal
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Inspector Gateway
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Sign in with authorized inspector credentials to audit courses, verify quality, and submit reports.
          </p>
        </div>

        {/* Login Card */}
        <div className="mt-8 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Inspector Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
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
                  className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Inspector Password
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-10 pr-11 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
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
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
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
          <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>Authorized Quality Audit Personnel Only</span>
          </div>
        </div>

        {/* Back link */}
        <div className="mt-6 text-center">
          <button
            onClick={() => onNavigate('/')}
            className="text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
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

