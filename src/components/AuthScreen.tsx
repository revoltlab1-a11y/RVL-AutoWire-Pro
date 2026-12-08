"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Mail, ShieldCheck, UserPlus, WifiOff, Zap } from "lucide-react";
import {
  completeGoogleRedirectIfPending,
  isAdminEmail,
  isFirebaseConfigured,
  registerWithEmailFirebase,
  sendFirebasePasswordReset,
  signInWithEmailFirebase,
  signInWithGoogleFirebase,
  warmUpFirebaseAuth,
} from "@/lib/firebaseClient";
import {
  loginWithCredentials,
  registerUserAccount,
  upsertExternalUserSession,
} from "@/lib/offlineDb";
import type { AppConfig, UserAccount } from "@/types/autowire";

interface AuthScreenProps {
  config: AppConfig;
  isOnline: boolean;
  onAuthenticated: (user: UserAccount) => void;
}

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : "Authentication failed.";
  if (msg.includes("auth/invalid-credential") || msg.includes("auth/wrong-password")) {
    return "Incorrect email or password. Please try again.";
  }
  if (msg.includes("auth/user-not-found")) {
    return "No account found for this email. Switch to Create Account.";
  }
  if (msg.includes("auth/email-already-in-use")) {
    return "This email is already registered. Please Sign In instead.";
  }
  if (msg.includes("auth/weak-password")) {
    return "Password must be at least 6 characters.";
  }
  if (msg.includes("auth/popup-closed-by-user")) {
    return "Google sign-in popup was closed before completing login.";
  }
  if (msg.includes("auth/popup-blocked")) {
    return "Your browser blocked the Google popup. Allow pop-ups in browser settings or use Email Sign-In below.";
  }
  if (msg.includes("auth/unauthorized-domain")) {
    return "Add this domain (rvl-autowire-pro.netlify.app) under Firebase Console → Authentication → Settings → Authorized domains.";
  }
  return msg;
}

export function AuthScreen({ config, isOnline, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<"technician" | "student">("technician");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const firebaseReady = isFirebaseConfigured();
  const onAuthenticatedRef = useRef(onAuthenticated);

  useEffect(() => {
    onAuthenticatedRef.current = onAuthenticated;
  }, [onAuthenticated]);

  useEffect(() => {
    if (!firebaseReady) return;
    warmUpFirebaseAuth();
    let cancelled = false;
    completeGoogleRedirectIfPending()
      .then(async (fbUser) => {
        if (cancelled || !fbUser?.email) return;
        const user = await upsertExternalUserSession({
          email: fbUser.email,
          displayName: fbUser.displayName || fbUser.email.split("@")[0],
          authProvider: "google",
          role: isAdminEmail(fbUser.email) ? "admin" : "technician",
        });
        if (!cancelled) onAuthenticatedRef.current(user);
      })
      .catch((err) => {
        if (!cancelled) setError(formatAuthError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [firebaseReady]);

  async function handleGoogleLogin() {
    setError("");
    setNotice("");
    if (!isOnline) {
      setError(
        "Google Sign-In needs internet for your first login. Offline users can sign in with their saved Email & Password."
      );
      return;
    }
    if (!firebaseReady) {
      setError(
        "Google Sign-In is not linked yet. Admin: add the 4 NEXT_PUBLIC_FIREBASE_* keys in Netlify Environment Variables."
      );
      return;
    }

    setBusy(true);
    try {
      const fbUser = await signInWithGoogleFirebase();
      if (!fbUser) {
        // Redirect flow started; browser will navigate to Google
        setNotice("Redirecting to Google account picker...");
        return;
      }
      const userEmail = fbUser.email;
      if (!userEmail) {
        throw new Error("Google account did not return an email address.");
      }
      const user = await upsertExternalUserSession({
        email: userEmail,
        displayName: fbUser.displayName || userEmail.split("@")[0],
        authProvider: "google",
        role: isAdminEmail(userEmail) ? "admin" : "technician",
      });
      onAuthenticated(user);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);

    try {
      const cleanEmail = email.trim();

      if (firebaseReady && isOnline && cleanEmail.includes("@")) {
        if (mode === "login") {
          const fbUser = await signInWithEmailFirebase(cleanEmail, password);
          const userEmail = fbUser.email || cleanEmail;
          const user = await upsertExternalUserSession({
            email: userEmail,
            displayName: fbUser.displayName || userEmail.split("@")[0],
            authProvider: "email",
            role: isAdminEmail(userEmail) ? "admin" : "technician",
            password,
          });
          onAuthenticated(user);
          return;
        } else {
          const fbUser = await registerWithEmailFirebase({
            email: cleanEmail,
            password,
            displayName,
          });
          const userEmail = fbUser.email || cleanEmail;
          const user = await upsertExternalUserSession({
            email: userEmail,
            displayName: displayName.trim() || userEmail.split("@")[0],
            authProvider: "email",
            role: isAdminEmail(userEmail) ? "admin" : role,
            password,
          });
          onAuthenticated(user);
          return;
        }
      }

      // Offline / local fallback (for cached users or before Firebase keys are configured)
      if (mode === "login") {
        const user = await loginWithCredentials(cleanEmail, password);
        onAuthenticated(user);
      } else {
        const user = await registerUserAccount({
          username: cleanEmail,
          password,
          displayName,
          role,
        });
        onAuthenticated(user);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setNotice("");
    if (!email.trim() || !email.includes("@")) {
      setError("Enter your email address above first, then click Forgot Password.");
      return;
    }
    if (!firebaseReady || !isOnline) {
      setError("Password reset requires internet and Firebase Email Auth.");
      return;
    }
    setBusy(true);
    try {
      await sendFirebasePasswordReset(email);
      setNotice("Password reset email sent! Check your inbox.");
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Left info panel */}
        <div className="p-8 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold mb-5">
              <Zap className="w-3.5 h-3.5" />
              {config.appName}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Auto Electrical Wiring Diagrams
            </h1>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              {config.tagline}
            </p>
            <p className="mt-2 text-xs text-sky-300/90">
              කාර්මික ශිල්පීන් (Technicians) සහ සිසුන් (Students) සඳහා ඉක්මනින් Wiring Diagrams ලබා ගැනීමට නිර්මාණය කර ඇත.
            </p>

            <div className="mt-6 space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5 bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                <WifiOff className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">First Login = Offline Ready</div>
                  <div className="text-slate-400 mt-0.5">
                    Sign in once with Google or your Email. Diagrams and unlocked packs stay saved offline in your device.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">Purchases Linked to Your Email</div>
                  <div className="text-slate-400 mt-0.5">
                    Any Pro wiring pack or plugin unlocked via web in-app purchase is permanently bound to your account.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400">
            Free for Technicians &amp; Automobile Students • Optional Pro Packs
          </div>
        </div>

        {/* Right form panel */}
        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-5">
            <div className="inline-flex rounded-xl bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                  setNotice("");
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === "login"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                  setNotice("");
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === "register"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Create Account
              </button>
            </div>

            <span
              className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${
                isOnline
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-amber-500/10 border-amber-500/30 text-amber-300"
              }`}
            >
              {isOnline ? "Online" : "Offline Local Auth"}
            </span>
          </div>

          {/* Continue with Google Button */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleLogin}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-semibold text-sm transition flex items-center justify-center gap-2.5 cursor-pointer shadow"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              or with email
            </span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm text-white"
                />
              </div>
            </div>

            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name / Workshop Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Nimal Auto Electrical"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Account Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole("technician")}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                        role === "technician"
                          ? "bg-sky-500/20 border-sky-400 text-sky-200"
                          : "bg-slate-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      Technician
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                        role === "student"
                          ? "bg-sky-500/20 border-sky-400 text-sky-200"
                          : "bg-slate-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      Student / Learner
                    </button>
                  </div>
                </div>
              </>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                {mode === "login" && firebaseReady && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 6 chars)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm text-white"
              />
            </div>

            {error && (
              <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            {notice && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {mode === "register" ? (
                <>
                  <UserPlus className="w-4 h-4" />
                  Create Account &amp; Enter App
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Sign In with Email
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
