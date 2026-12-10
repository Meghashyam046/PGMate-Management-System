import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../utils/formatters';
import { validateNonTempEmail } from '../../utils/validators';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailErr = validateNonTempEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setSubmitting(true);

    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'owner' ? '/owner/dashboard' : '/tenant/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to sign in. Please verify your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6fb] lg:grid lg:grid-cols-12">
      {/* Left Form Column */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:col-span-6 lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="mb-7">
            <span className="bg-gradient-to-r from-indigo-600 to-teal-600 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
              PGMate
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Sign in to your account
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Only verified permanent email addresses are accepted (temporary emails are blocked).
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-gradient-to-r from-indigo-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Disposable domains (e.g., Mailinator, TempMail, Yopmail) are blocked.</span>
          </div>

          <p className="mt-5 border-t border-slate-100 pt-5 text-sm text-slate-600">
            New to PGMate?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create an owner or tenant account
            </Link>
          </p>
        </div>
      </div>

      {/* Right Visual Showcase Column */}
      <div className="relative hidden overflow-hidden bg-slate-900 lg:col-span-6 lg:flex lg:flex-col lg:justify-end">
        <img
          src="/src/assets/images/pg_building_exterior_1796814908023.jpg"
          alt="PGMate smart co-living residence exterior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-indigo-950/35" />

        <div className="relative z-10 p-12 text-white xl:p-16">
          <p className="text-sm font-semibold text-teal-300">Smart PG Management System</p>
          <h2 className="mt-3 max-w-lg text-3xl font-bold leading-snug tracking-tight [text-wrap:balance]">
            Rooms, Rent Follow-ups, Weekly Mess Menu &amp; Live Notices in One Place.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200">
            Built for PG owners and residents to coordinate bed allocations, maintenance tickets,
            gallery tours, and monthly rent tracking effortlessly.
          </p>
        </div>
      </div>
    </div>
  );
};
