import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  OWNER_EMAIL,
  firebaseConfig,
  logout,
  resetOwnerPassword,
  sendOwnerVerification,
} from '../firebase';

interface LoginViewProps {
  user: User | null;
  busy: boolean;
  authError: string | null;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onRecheckVerification: () => Promise<void>;
}

export function LoginView({
  user,
  busy,
  authError,
  onEmailSignIn,
  onGoogleSignIn,
  onRecheckVerification,
}: LoginViewProps) {
  const [email, setEmail] = useState(OWNER_EMAIL);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [missingPasswordMsg, setMissingPasswordMsg] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const isUnverifiedOwner = Boolean(
    user &&
      user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase() &&
      !user.emailVerified,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setMissingPasswordMsg(null);
    if (!password.trim()) {
      setMissingPasswordMsg(
        `Password is empty. Enter your password for ${email || OWNER_EMAIL}, send a reset link below, or click Continue with Google to open the dashboard directly.`,
      );
      return;
    }
    await onEmailSignIn(email, password);
  };

  const handleReset = async () => {
    setActionError(null);
    setMissingPasswordMsg(null);
    setResetSent(false);
    try {
      await resetOwnerPassword(email || OWNER_EMAIL);
      setResetSent(true);
      setCooldown(30);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to send password reset email right now.',
      );
    }
  };

  const handleResendVerification = async () => {
    if (!user || cooldown > 0) return;
    setActionError(null);
    setSendingVerify(true);
    try {
      await sendOwnerVerification(user);
      setVerificationSent(true);
      setCooldown(30);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not send verification link. Wait a moment or use Continue with Google.',
      );
    } finally {
      setSendingVerify(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FA] lg:grid lg:grid-cols-12">
      {/* Left studio column */}
      <div className="hidden flex-col justify-between bg-[#1E1520] p-12 text-white lg:col-span-5 lg:flex">
        <div className="flex items-center gap-3">
          <img
            src="/slt-logo.jpg"
            alt="Shravani Ladies Tailor"
            className="h-11 w-11 rounded-lg border border-white/20 object-cover"
          />
          <span className="font-display text-lg font-semibold tracking-tight">
            Shravani Admin
          </span>
        </div>

        <div className="max-w-md space-y-5">
          <h1
            className="font-display text-4xl font-semibold leading-tight tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Owner control desk for your boutique app.
          </h1>
          <p className="text-[15px] leading-relaxed text-white/75">
            Sign in directly with your owner Google account ({OWNER_EMAIL}), or use your Firebase
            password with instant verification and reset links.
          </p>
          <div className="border-t border-white/15 pt-5 text-xs leading-relaxed text-white/65">
            <p className="font-mono">Project: {firebaseConfig.projectId}</p>
            <p className="mt-1">Database: Default Firestore · Bengaluru Boutique</p>
          </div>
        </div>

        <p className="text-xs text-white/55">
          Shravani Ladies Tailor · KS Town, Bengaluru - 560060 · +91 9972487341
        </p>
      </div>

      {/* Right sign-in column */}
      <div className="flex min-h-screen items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md rounded-xl border border-[#E6DFE5] bg-white p-8 sm:p-10">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <img
              src="/slt-logo.jpg"
              alt="Shravani Ladies Tailor"
              className="h-10 w-10 rounded-lg border border-[#E6DFE5] object-cover"
            />
            <span className="font-display text-lg font-semibold text-[#1E1520]">
              Shravani Admin
            </span>
          </div>

          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
            {user ? 'Verify owner access' : 'Owner Sign In'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#665868]">
            {isUnverifiedOwner
              ? `Signed in as ${user?.email}. Open the verification link sent to your Gmail — or click Continue with Google to open the dashboard directly.`
              : user
                ? `Signed in as ${user.email}. Only the owner account (${OWNER_EMAIL}) can open this dashboard.`
                : `Sign in directly with Google (${OWNER_EMAIL}), or enter your password below.`}
          </p>

          {(authError || actionError || missingPasswordMsg) && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-800">
              {missingPasswordMsg || authError || actionError}
            </div>
          )}

          {resetSent && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs leading-relaxed text-teal-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Password reset link sent to <strong>{email || OWNER_EMAIL}</strong>. Check your
                Gmail inbox (and Spam folder), set your password, and sign in here.
              </span>
            </div>
          )}

          {verificationSent && isUnverifiedOwner && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs leading-relaxed text-teal-900">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Fresh verification link sent to <strong>{user?.email}</strong>. Click the link in
                your inbox, then press <strong>I verified — Open Dashboard</strong>.
              </span>
            </div>
          )}

          {user ? (
            <div className="mt-6 space-y-3">
              {isUnverifiedOwner && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRecheckVerification()}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D655E] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
                    <span>I verified — Open Dashboard</span>
                  </button>

                  <button
                    type="button"
                    disabled={sendingVerify || cooldown > 0}
                    onClick={() => void handleResendVerification()}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6DFE5] bg-white px-4 py-2.5 text-sm font-medium text-[#1E1520] transition hover:bg-[#F8F7FA] disabled:opacity-60"
                  >
                    <MailCheck className="h-4 w-4 text-[#0F766E]" />
                    <span>
                      {sendingVerify
                        ? 'Sending link…'
                        : cooldown > 0
                          ? `Resend verification link (${cooldown}s)`
                          : 'Resend verification link'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onGoogleSignIn()}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#A61B55] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8C1547] disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Continue with Google (Direct Access)</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => void logout()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6DFE5] bg-white px-4 py-2.5 text-sm font-medium text-[#524554] transition hover:border-[#A61B55] hover:text-[#A61B55]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out ({user.email})</span>
              </button>
            </div>
          ) : (
            <>
              {/* Direct Google Sign-In primary button */}
              <button
                type="button"
                disabled={busy}
                onClick={() => void onGoogleSignIn()}
                className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#A61B55] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#8C1547] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{busy ? 'Opening dashboard…' : 'Continue with Google (Direct Sign-In)'}</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-[#665868]">
                <span className="h-px flex-1 bg-[#E6DFE5]" />
                <span>or sign in with password</span>
                <span className="h-px flex-1 bg-[#E6DFE5]" />
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="owner-email"
                    className="mb-1.5 block text-xs font-medium text-[#665868]"
                  >
                    Owner Email
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={OWNER_EMAIL}
                    className="w-full rounded-lg border border-[#E6DFE5] bg-[#F8F7FA] px-3.5 py-2.5 text-sm font-medium text-[#1E1520] focus:border-[#A61B55] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="owner-password"
                      className="text-xs font-medium text-[#665868]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={cooldown > 0}
                      onClick={() => void handleReset()}
                      className="text-xs font-medium text-[#A61B55] hover:underline disabled:opacity-60"
                    >
                      {cooldown > 0 ? `Sent (${cooldown}s)` : 'Send reset / verify link'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="owner-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (missingPasswordMsg) setMissingPasswordMsg(null);
                      }}
                      placeholder="Enter your owner password"
                      className="w-full rounded-lg border border-[#E6DFE5] bg-white px-3.5 py-2.5 pr-11 text-sm text-[#1E1520] focus:border-[#A61B55] focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#665868] hover:bg-[#F8F7FA] hover:text-[#1E1520]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6DFE5] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E1520] transition hover:border-[#A61B55] hover:text-[#A61B55] disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>{busy ? 'Checking password…' : 'Sign In with Password'}</span>
                </button>
              </form>

              <p className="mt-6 text-xs leading-relaxed text-[#665868]">
                Signing in with Google ({OWNER_EMAIL}) opens the Admin Dashboard directly. Missing
                password or expired verification link? Use the reset/resend link button above.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
