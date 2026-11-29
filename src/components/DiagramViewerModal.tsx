"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Lock,
  MessageSquarePlus,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { UI_TEXT } from "@/lib/i18n";
import type { DiagramComment, UserAccount, WiringDiagram } from "@/types/autowire";

interface DiagramViewerModalProps {
  diagram: WiringDiagram;
  user: UserAccount;
  comments: DiagramComment[];
  isOnline: boolean;
  lang: Lang;
  onClose: () => void;
  onAddComment: (diagramId: string, text: string) => Promise<void>;
  onRequestPurchase: (diagram: WiringDiagram) => void;
}

export function DiagramViewerModal({
  diagram,
  user,
  comments,
  isOnline,
  lang,
  onClose,
  onAddComment,
  onRequestPurchase,
}: DiagramViewerModalProps) {
  const t = UI_TEXT[lang];
  const [zoom, setZoom] = useState(1);
  const [commentText, setCommentText] = useState("");
  const [posting, setPosting] = useState(false);

  const hasAccess =
    !diagram.isPaid ||
    user.role === "admin" ||
    user.purchasedDiagramIds.includes(diagram.id);

  const diagramComments = comments.filter((c) => c.diagramId === diagram.id);

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setPosting(true);
    try {
      await onAddComment(diagram.id, trimmed);
      setCommentText("");
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
      <div className="w-full max-w-6xl max-h-[94vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-950 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                {diagram.make} • {diagram.model}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {diagram.system}
              </span>
              {diagram.isPaid ? (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  PRO • LKR {diagram.priceLkr.toLocaleString()}
                </span>
              ) : (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {t.freeBadge}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-1">
              {diagram.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close diagram"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid lg:grid-cols-12">
          {/* Left: Zoomable Diagram + Connections */}
          <div className="lg:col-span-8 p-4 sm:p-5 space-y-5 border-b lg:border-b-0 lg:border-r border-slate-800">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {diagram.summary}
            </p>

            {!hasAccess ? (
              <div className="rounded-2xl border border-amber-500/40 bg-slate-950 p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Pro Wiring Diagram Locked
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md mx-auto">
                    Unlock this schematic &amp; full connection pinout for{" "}
                    <span className="text-sky-300 font-mono">@{user.username}</span>. Once
                    purchased, it remains permanently available offline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRequestPurchase(diagram)}
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  {t.unlockNow} — LKR {diagram.priceLkr.toLocaleString()}
                </button>
              </div>
            ) : (
              <>
                {/* Diagram Viewport */}
                <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 text-xs">
                    <span className="text-slate-400 font-mono">
                      Zoom: {Math.round(zoom * 100)}% • {diagram.mediaType.toUpperCase()}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        title="Zoom out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoom(1)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        title="Reset zoom"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        title="Zoom in"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="overflow-auto max-h-[430px] p-3 flex items-center justify-center bg-[#090e1a]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={diagram.imageDataUrl}
                      alt={diagram.title}
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: "center top",
                      }}
                      className="max-w-full rounded-lg transition-transform duration-150 select-none"
                    />
                  </div>
                </div>

                {/* Wiring Connections Guide */}
                <div>
                  <h3 className="text-sm font-bold text-white mb-2.5 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-sky-400" />
                    {t.connectionsTitle}
                  </h3>
                  {diagram.connections.length === 0 ? (
                    <div className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-4">
                      No pinout rows added yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {diagram.connections.map((conn, idx) => (
                        <div
                          key={`${conn.pinOrWire}-${idx}`}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid sm:grid-cols-12 gap-2 items-center text-xs"
                        >
                          <div className="sm:col-span-3 font-mono font-bold text-sky-300">
                            {conn.pinOrWire}
                          </div>
                          <div className="sm:col-span-3 flex items-center gap-2 text-slate-200 font-medium">
                            <span
                              className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                              style={{ backgroundColor: conn.colorHex || "#94a3b8" }}
                            />
                            {conn.color}
                          </div>
                          <div className="sm:col-span-3 text-emerald-300 font-medium">
                            {conn.destination}
                          </div>
                          <div className="sm:col-span-3 text-slate-400">{conn.note}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right: Comments & Field Notes */}
          <div className="lg:col-span-4 p-4 sm:p-5 flex flex-col bg-slate-950/50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-amber-400" />
                {t.commentsTitle}
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                {diagramComments.length}
              </span>
            </div>

            <form onSubmit={handleCommentSubmit} className="space-y-2 mb-4">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={t.addCommentPlaceholder}
                className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs text-white resize-none"
              />
              {!isOnline && (
                <div className="text-[11px] text-amber-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  {t.offlineQueueHint}
                </div>
              )}
              <button
                type="submit"
                disabled={posting || !commentText.trim()}
                className="w-full py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {t.postComment}
              </button>
            </form>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
              {diagramComments.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8 border border-dashed border-slate-800 rounded-xl">
                  No field notes yet. Share your test results or question!
                </div>
              ) : (
                diagramComments.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-sky-300">
                          @{c.username}
                        </span>
                        <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                          {c.userRole}
                        </span>
                      </div>
                      {c.syncStatus === "pending" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded">
                          <Clock className="w-2.5 h-2.5" />
                          Pending Sync
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Synced
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{c.text}</p>
                    <div className="text-[10px] text-slate-500">
                      {new Date(c.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
