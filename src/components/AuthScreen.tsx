"use client";

import { useState } from "react";
import { Lock, ShieldCheck, UserPlus, WifiOff, Wrench, Zap } from "lucide-react";
import { loginWithCredentials, registerUserAccount } from "@/lib/offlineDb";
import type { AppConfig, UserAccount } from "@/types/autowire";

interface AuthScreenProps {
  config: AppConfig;
  isOnline: boolean;
  onAuthenticated: (user: UserAccount) => void;
}

export function AuthScreen({ config, isOnline, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<"technician" | "student">("technician");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user =
        mode === "login"
          ? await loginWithCredentials(username, password)
          : await registerUserAccount({ username, password, displayName, role });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(user: string, pass: string) {
    setMode("login");
    setUsername(user);
    setPassword(pass);
    setError("");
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
                    Sign in once with your username &amp; password. Diagrams and unlocked packs stay saved offline in your device.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">Purchases Linked to Username</div>
                  <div className="text-slate-400 mt-0.5">
                    Any Pro wiring pack or plugin unlocked via web in-app purchase is permanently bound to your username.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
              Quick Demo Logins (1-Click Fill)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemo("tech1", "1234")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-sky-300 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                Technician: tech1 / 1234
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin", "admin123")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-medium text-amber-300 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Admin: admin / admin123
              </button>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <div className="inline-flex rounded-xl bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. kasun_auto"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm text-white"
              />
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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm text-white"
              />
            </div>

            {error && (
              <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {error}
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
                  Login &amp; Cache Offline
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
