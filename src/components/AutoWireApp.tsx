"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Car,
  CheckCircle2,
  CloudOff,
  Languages,
  Lock,
  LogOut,
  MessageSquare,
  PlugZap,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Unlock,
  Wifi,
  WifiOff,
  Wrench,
  Zap,
} from "lucide-react";
import { AdminPanel } from "@/components/AdminPanel";
import { AuthScreen } from "@/components/AuthScreen";
import { DiagramViewerModal } from "@/components/DiagramViewerModal";
import { PluginDrawer } from "@/components/PluginDrawer";
import { PurchaseModal } from "@/components/PurchaseModal";
import type { Lang } from "@/lib/i18n";
import { UI_TEXT } from "@/lib/i18n";
import { signOutFirebase } from "@/lib/firebaseClient";
import {
  cloudDeleteDoc,
  cloudPutDoc,
  cloudSyncUserAccount,
  pullOrInitCloudSnapshot,
} from "@/lib/cloudSync";
import {
  initializeOfflineStore,
  logoutSession,
  removeCategory,
  removeDiagram,
  removePlugin,
  replaceStoreItems,
  saveAppConfig,
  saveCategory,
  saveComment,
  saveDiagram,
  savePlugin,
  saveUserPurchase,
  syncPendingCommentsInDb,
} from "@/lib/offlineDb";
import { SEED_CONFIG } from "@/lib/seedData";
import type {
  AppConfig,
  AppPlugin,
  DiagramComment,
  UserAccount,
  VehicleCategory,
  WiringDiagram,
} from "@/types/autowire";

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function AutoWireApp() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [diagrams, setDiagrams] = useState<WiringDiagram[]>([]);
  const [comments, setComments] = useState<DiagramComment[]>([]);
  const [plugins, setPlugins] = useState<AppPlugin[]>([]);
  const [config, setConfig] = useState<AppConfig>(SEED_CONFIG);

  // Filters & UI state
  const [lang, setLang] = useState<Lang>("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "owned">("all");
  const [activeDiagramId, setActiveDiagramId] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showPlugins, setShowPlugins] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<{
    type: "diagram" | "plugin";
    id: string;
    title: string;
    priceLkr: number;
  } | null>(null);

  // Connectivity state (supports real navigator.onLine + workshop offline test toggle)
  const browserOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => navigator.onLine,
    () => true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const isOnline = browserOnline && !simulatedOffline;

  const t = UI_TEXT[lang];

  const syncWithCloud = useCallback(
    async (
      currentUser: UserAccount | null,
      fallback: {
        categories: VehicleCategory[];
        diagrams: WiringDiagram[];
        comments: DiagramComment[];
        plugins: AppPlugin[];
        config: AppConfig;
      }
    ) => {
      if (!navigator.onLine) return;
      const res = await pullOrInitCloudSnapshot({
        isAdmin: currentUser?.role === "admin",
        localFallback: fallback,
      });
      if (res.connected && res.snapshot) {
        setCloudSynced(true);
        const snap = res.snapshot;
        setCategories(snap.categories);
        setDiagrams(snap.diagrams);
        setComments(snap.comments);
        setPlugins(snap.plugins);
        if (snap.config) setConfig(snap.config);

        await Promise.all([
          replaceStoreItems("categories", snap.categories),
          replaceStoreItems("diagrams", snap.diagrams),
          replaceStoreItems("comments", snap.comments),
          replaceStoreItems("plugins", snap.plugins),
          snap.config ? replaceStoreItems("config", [snap.config]) : Promise.resolve(),
        ]);
      } else {
        setCloudSynced(res.connected);
      }

      if (currentUser) {
        const mergedUser = await cloudSyncUserAccount(currentUser);
        setUser(mergedUser);
      }
    },
    []
  );

  const loadData = useCallback(async () => {
    try {
      const store = await initializeOfflineStore();
      setCategories(store.categories);
      setDiagrams(store.diagrams);
      setComments(store.comments);
      setPlugins(store.plugins);
      setConfig(store.config);
      setUser(store.activeUser);

      await syncWithCloud(store.activeUser, {
        categories: store.categories,
        diagrams: store.diagrams,
        comments: store.comments,
        plugins: store.plugins,
        config: store.config,
      });
    } finally {
      setLoading(false);
    }
  }, [syncWithCloud]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-sync pending comments whenever connection comes back online
  useEffect(() => {
    if (!isOnline) return;
    const pending = comments.filter((c) => c.syncStatus === "pending");
    if (pending.length === 0) return;
    syncPendingCommentsInDb().then(async (synced) => {
      setComments(synced);
      for (const item of pending) {
        await cloudPutDoc("comments", item.id, { ...item, syncStatus: "synced" });
      }
    });
  }, [isOnline, comments]);

  const pendingCount = useMemo(
    () => comments.filter((c) => c.syncStatus === "pending").length,
    [comments]
  );

  const activeDiagram = useMemo(
    () => diagrams.find((d) => d.id === activeDiagramId) ?? null,
    [diagrams, activeDiagramId]
  );

  const filteredDiagrams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return diagrams.filter((d) => {
      if (selectedCategoryId !== "all" && d.categoryId !== selectedCategoryId) {
        return false;
      }
      if (priceFilter === "free" && d.isPaid) return false;
      if (priceFilter === "owned") {
        const owned =
          !d.isPaid ||
          user?.role === "admin" ||
          Boolean(user?.purchasedDiagramIds.includes(d.id));
        if (!owned) return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.make.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        d.system.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [diagrams, selectedCategoryId, priceFilter, searchQuery, user]);

  async function handleAddComment(diagramId: string, text: string) {
    if (!user) return;
    const newComment: DiagramComment = {
      id: `cmt-${Date.now()}`,
      diagramId,
      username: user.username,
      userRole: user.role,
      text,
      createdAt: new Date().toISOString(),
      syncStatus: isOnline ? "synced" : "pending",
    };
    await saveComment(newComment);
    if (isOnline) {
      await cloudPutDoc("comments", newComment.id, newComment);
    }
    setComments((prev) => [newComment, ...prev]);
  }

  async function handleConfirmPurchase() {
    if (!user || !purchaseTarget) return;
    const updatedUser = await saveUserPurchase(
      user.username,
      purchaseTarget.type,
      purchaseTarget.id
    );
    const syncedUser = isOnline ? await cloudSyncUserAccount(updatedUser) : updatedUser;
    setUser(syncedUser);
    setPurchaseTarget(null);
  }

  function handleLogout() {
    logoutSession();
    void signOutFirebase();
    setUser(null);
    setShowAdmin(false);
    setActiveDiagramId(null);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Zap className="w-5 h-5 text-amber-400 animate-pulse" />
          Loading offline wiring database...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        config={config}
        isOnline={isOnline}
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          void syncWithCloud(loggedInUser, {
            categories,
            diagrams,
            comments,
            plugins,
            config,
          });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Announcement Strip */}
      <div className="bg-sky-950/70 border-b border-sky-900/60 px-4 py-1.5 text-[11px] text-sky-200 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          {config.announcement}
        </span>
        <span className="font-mono text-sky-300/90 flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
              cloudSynced
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : "bg-slate-800 text-slate-300 border border-slate-700"
            }`}
          >
            {cloudSynced ? "Cloud Synced" : "Local Offline DB"}
          </span>
          <span>
            @{user.username} ({user.role})
          </span>
        </span>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white leading-tight">
                {config.appName}
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                {t.fastLookupSubtitle}
              </p>
            </div>
          </div>

          {/* Search Bar (Fast Technician Lookup) */}
          <div className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
            />
          </div>

          {/* Right Controls */}
          <div className="order-2 sm:order-3 flex flex-wrap items-center gap-2">
            {/* Offline / Online Status & Simulator Toggle */}
            <button
              type="button"
              onClick={() => setSimulatedOffline((v) => !v)}
              title="Click to test Offline Mode"
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                isOnline
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-amber-500/15 border-amber-500/40 text-amber-300"
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  {t.onlineMode}
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  {t.offlineMode}
                </>
              )}
            </button>

            {pendingCount > 0 && (
              <span className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-semibold flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                {pendingCount} {t.syncPending}
              </span>
            )}

            {/* Bilingual Toggle */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === "en" ? "si" : "en"))}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-sky-400" />
              {lang === "en" ? "සිංහල" : "EN"}
            </button>

            {/* Plugins */}
            <button
              type="button"
              onClick={() => setShowPlugins(true)}
              className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <PlugZap className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Plugins</span>
            </button>

            {/* Admin-only Studio Button */}
            {user.role === "admin" && (
              <button
                type="button"
                onClick={() => setShowAdmin(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                {t.adminPanel}
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title={t.logout}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout: Vehicle Category Sidebar + Fast Diagram Grid */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 grid lg:grid-cols-12 gap-6">
        {/* Left: Vehicle Model Category Menu */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
            <div className="text-[11px] uppercase tracking-wider font-bold text-slate-400 px-2 mb-2">
              Vehicle Model Menu
            </div>
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("all")}
                className={`shrink-0 w-auto lg:w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition ${
                  selectedCategoryId === "all"
                    ? "bg-sky-500 text-slate-950"
                    : "bg-slate-950/60 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Car className="w-3.5 h-3.5" />
                  {t.allModels}
                </span>
                <span className="font-mono text-[11px] opacity-80">{diagrams.length}</span>
              </button>

              {categories.map((cat) => {
                const count = diagrams.filter((d) => d.categoryId === cat.id).length;
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`shrink-0 w-auto lg:w-full text-left px-3 py-2 rounded-xl text-xs transition cursor-pointer border ${
                      active
                        ? "bg-sky-500/20 border-sky-400 text-white"
                        : "bg-slate-950/40 border-transparent text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {cat.make} {cat.model}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{count}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {cat.chassisOrEngine}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Admin-Customizable Quick Filters */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 hidden lg:block space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-bold text-slate-400 px-1">
              Quick System Shortcuts
            </div>
            <div className="flex flex-wrap gap-1.5">
              {config.customMenuItems
                .filter((m) => m.enabled)
                .map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSearchQuery(m.filterTag)}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-sky-300 cursor-pointer"
                  >
                    {m.label}
                  </button>
                ))}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 cursor-pointer"
                >
                  Clear Filter
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5">
              <CloudOff className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {t.offlineReady}: {diagrams.length} items saved locally
            </div>
          </div>
        </aside>

        {/* Right: Quick Filter Bar + Diagrams Grid */}
        <main className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: t.allSystems },
                { id: "free", label: t.freeOnly },
                { id: "owned", label: t.purchasedOnly },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setPriceFilter(pill.id as "all" | "free" | "owned")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer border ${
                    priceFilter === pill.id
                      ? "bg-slate-100 text-slate-950 border-white"
                      : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400 font-mono">
              Showing {filteredDiagrams.length} diagram{filteredDiagrams.length === 1 ? "" : "s"}
            </div>
          </div>

          {filteredDiagrams.length === 0 ? (
            <div className="bg-slate-900 border border-dashed border-slate-800 rounded-2xl p-12 text-center space-y-2">
              <Wrench className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-semibold text-white">No matching diagrams found</div>
              <p className="text-xs text-slate-400">
                Try another vehicle model, engine code, or clear your search filter.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredDiagrams.map((diagram) => {
                const isOwned =
                  !diagram.isPaid ||
                  user.role === "admin" ||
                  user.purchasedDiagramIds.includes(diagram.id);
                const commentCount = comments.filter(
                  (c) => c.diagramId === diagram.id
                ).length;

                return (
                  <div
                    key={diagram.id}
                    className="group bg-slate-900 border border-slate-800 hover:border-sky-500/50 rounded-2xl overflow-hidden flex flex-col transition shadow-lg"
                  >
                    {/* Preview thumbnail */}
                    <div
                      onClick={() => setActiveDiagramId(diagram.id)}
                      className="relative h-40 bg-slate-950 border-b border-slate-800 overflow-hidden cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={diagram.imageDataUrl}
                        alt={diagram.title}
                        className={`w-full h-full object-cover transition duration-200 group-hover:scale-105 ${
                          !isOwned ? "blur-[3px] opacity-60" : ""
                        }`}
                      />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-700 text-[10px] font-bold text-sky-300">
                          {diagram.make}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-700 text-[10px] font-medium text-slate-200">
                          {diagram.system}
                        </span>
                      </div>

                      <div className="absolute top-2.5 right-2.5">
                        {!diagram.isPaid ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/90 text-slate-950 text-[10px] font-extrabold">
                            {t.freeBadge}
                          </span>
                        ) : isOwned ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/90 text-slate-950 text-[10px] font-extrabold">
                            <CheckCircle2 className="w-3 h-3" />
                            {t.unlockedBadge}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                            <Lock className="w-3 h-3" />
                            LKR {diagram.priceLkr}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="text-[11px] font-semibold text-amber-300/90">
                          {diagram.model}
                        </div>
                        <h3 className="text-sm font-bold text-white mt-0.5 line-clamp-2">
                          {diagram.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                          {diagram.summary}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {commentCount}
                        </span>

                        {isOwned ? (
                          <button
                            type="button"
                            onClick={() => setActiveDiagramId(diagram.id)}
                            className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            {t.openDiagram}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setPurchaseTarget({
                                type: "diagram",
                                id: diagram.id,
                                title: diagram.title,
                                priceLkr: diagram.priceLkr,
                              })
                            }
                            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            {t.unlockNow}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {activeDiagram && (
        <DiagramViewerModal
          diagram={activeDiagram}
          user={user}
          comments={comments}
          isOnline={isOnline}
          lang={lang}
          onClose={() => setActiveDiagramId(null)}
          onAddComment={handleAddComment}
          onRequestPurchase={(d) =>
            setPurchaseTarget({
              type: "diagram",
              id: d.id,
              title: d.title,
              priceLkr: d.priceLkr,
            })
          }
        />
      )}

      {showPlugins && (
        <PluginDrawer
          plugins={plugins}
          user={user}
          onClose={() => setShowPlugins(false)}
          onRequestPurchasePlugin={(p) =>
            setPurchaseTarget({
              type: "plugin",
              id: p.id,
              title: p.name,
              priceLkr: p.priceLkr,
            })
          }
        />
      )}

      {showAdmin && user.role === "admin" && (
        <AdminPanel
          categories={categories}
          diagrams={diagrams}
          plugins={plugins}
          config={config}
          adminUsername={user.username}
          onClose={() => setShowAdmin(false)}
          onSaveDiagram={async (d) => {
            await saveDiagram(d);
            if (isOnline) await cloudPutDoc("diagrams", d.id, d);
            setDiagrams((prev) => [d, ...prev.filter((x) => x.id !== d.id)]);
          }}
          onDeleteDiagram={async (id) => {
            await removeDiagram(id);
            if (isOnline) await cloudDeleteDoc("diagrams", id);
            setDiagrams((prev) => prev.filter((x) => x.id !== id));
          }}
          onSaveCategory={async (cat) => {
            await saveCategory(cat);
            if (isOnline) await cloudPutDoc("categories", cat.id, cat);
            setCategories((prev) => [...prev.filter((c) => c.id !== cat.id), cat]);
          }}
          onDeleteCategory={async (id) => {
            await removeCategory(id);
            if (isOnline) await cloudDeleteDoc("categories", id);
            setCategories((prev) => prev.filter((c) => c.id !== id));
          }}
          onSavePlugin={async (plugin) => {
            await savePlugin(plugin);
            if (isOnline) await cloudPutDoc("plugins", plugin.id, plugin);
            setPlugins((prev) => {
              const exists = prev.some((x) => x.id === plugin.id);
              return exists
                ? prev.map((x) => (x.id === plugin.id ? plugin : x))
                : [...prev, plugin];
            });
          }}
          onDeletePlugin={async (id) => {
            await removePlugin(id);
            if (isOnline) await cloudDeleteDoc("plugins", id);
            setPlugins((prev) => prev.filter((p) => p.id !== id));
          }}
          onSaveConfig={async (nextCfg) => {
            await saveAppConfig(nextCfg);
            if (isOnline) await cloudPutDoc("config", "main", nextCfg);
            setConfig(nextCfg);
          }}
        />
      )}

      {purchaseTarget && (
        <PurchaseModal
          username={user.username}
          itemTitle={purchaseTarget.title}
          itemType={purchaseTarget.type}
          priceLkr={purchaseTarget.priceLkr}
          onClose={() => setPurchaseTarget(null)}
          onConfirmPurchase={handleConfirmPurchase}
        />
      )}
    </div>
  );
}
