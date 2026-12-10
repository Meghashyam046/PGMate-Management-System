import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../utils/formatters';
import { checkPasswordRules, validateNonTempEmail } from '../../utils/validators';
import type { UserRole } from '../../types';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('tenant');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const pwRules = checkPasswordRules(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const emailErr = validateNonTempEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    if (!pwRules.isValid) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
      });
      navigate(user.role === 'owner' ? '/owner/dashboard' : '/tenant/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to create account. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const ruleItems = [
    { ok: pwRules.minLength, label: '8+ characters' },
    { ok: pwRules.hasUpper, label: 'Uppercase (A-Z)' },
    { ok: pwRules.hasLower, label: 'Lowercase (a-z)' },
    { ok: pwRules.hasNumber, label: 'Number (0-9)' },
    { ok: pwRules.hasSymbol, label: 'Symbol (!@#$...)' },
  ];

  return (
    <div className="min-h-screen bg-[#f4f6fb] lg:grid lg:grid-cols-12">
      {/* Left Form Column */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:col-span-6 lg:px-16 xl:px-20">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          <div className="mb-6">
            <span className="bg-gradient-to-r from-indigo-600 to-teal-600 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
              PGMate
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Register with a valid permanent email and strong password.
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
            {/* Role Selector */}
            <div>
              <span className="block text-sm font-medium text-slate-700">Account type</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setRole('tenant')}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    role === 'tenant'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tenant
                </button>
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    role === 'owner'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Owner
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@gmail.com"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700">
                  Phone number
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                Strong Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="e.g. PgMate@2026"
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

              {/* Password Strength Checklist */}
              <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg bg-slate-50 p-2.5 text-xs">
                {ruleItems.map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-1.5 ${
                      item.ok ? 'font-medium text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {item.ok ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <X className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-gradient-to-r from-indigo-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating account...' : `Register as ${role === 'owner' ? 'Owner' : 'Tenant'}`}
            </button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-5 text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right Context Column */}
      <div className="relative hidden overflow-hidden bg-slate-900 lg:col-span-6 lg:flex lg:flex-col lg:justify-end">
        <img
          src="/src/assets/images/pg_twin_room_1796814907936.jpg"
          alt="Furnished twin sharing PG bedroom"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-indigo-950/35" />

        <div className="relative z-10 p-12 text-white xl:p-16">
          <p className="text-sm font-semibold text-amber-300">Role-Based PG Workspace</p>
          <h2 className="mt-3 max-w-lg text-3xl font-bold leading-snug tracking-tight [text-wrap:balance]">
            {role === 'owner'
              ? 'Manage rooms, rent follow-ups, weekly food menus, and photos with zero spreadsheets.'
              : 'View your allocated room, weekly mess menu, rent status, and live PG announcements.'}
          </h2>
        </div>
      </div>
    </div>
  );
};
