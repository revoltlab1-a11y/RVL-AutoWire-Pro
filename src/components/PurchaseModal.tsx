"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Lock, ShieldCheck, X } from "lucide-react";

interface PurchaseModalProps {
  username: string;
  itemTitle: string;
  itemType: "diagram" | "plugin";
  priceLkr: number;
  onClose: () => void;
  onConfirmPurchase: () => Promise<void>;
}

export function PurchaseModal({
  username,
  itemTitle,
  itemType,
  priceLkr,
  onClose,
  onConfirmPurchase,
}: PurchaseModalProps) {
  const [gateway, setGateway] = useState<"payhere" | "stripe" | "demo">("payhere");
  const [processing, setProcessing] = useState(false);

  async function handleBuy() {
    setProcessing(true);
    try {
      await onConfirmPurchase();
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-white text-sm">Web In-App Purchase</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
              Pro {itemType === "diagram" ? "Wiring Diagram" : "Plugin Tool"}
            </div>
            <div className="text-base font-bold text-white mt-1">{itemTitle}</div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-300 border-t border-slate-800 pt-3">
              <span>Bound to Username:</span>
              <span className="font-mono font-bold text-sky-300">@{username}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-sm">
              <span className="text-slate-400">One-time Unlock Price:</span>
              <span className="font-bold text-emerald-400">
                LKR {priceLkr.toLocaleString()}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">
              Payment Method (Demo Checkout — Gateway Ready)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "payhere", label: "PayHere LK" },
                { id: "stripe", label: "Card / Stripe" },
                { id: "demo", label: "Instant Demo" },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGateway(g.id as "payhere" | "stripe" | "demo")}
                  className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    gateway === g.id
                      ? "bg-amber-500/20 border-amber-400 text-amber-200"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-400 bg-slate-800/50 rounded-xl p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Once unlocked, this item stays saved to <strong className="text-white">@{username}</strong> for full offline access without internet.
            </span>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBuy}
              disabled={processing}
              className="flex-[2] py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {processing ? (
                "Unlocking..."
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Unlock Now (LKR {priceLkr.toLocaleString()})
                </>
              )}
            </button>
          </div>
          <div className="text-[10px] text-center text-slate-500 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            Prototype simulated checkout — ready to wire PayHere / Stripe webhook
          </div>
        </div>
      </div>
    </div>
  );
}
