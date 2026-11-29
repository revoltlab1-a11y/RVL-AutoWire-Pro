"use client";

import { useState } from "react";
import { Activity, Calculator, Cpu, ExternalLink, Lock, PlugZap, X } from "lucide-react";
import type { AppPlugin, UserAccount } from "@/types/autowire";

interface PluginDrawerProps {
  plugins: AppPlugin[];
  user: UserAccount;
  onClose: () => void;
  onRequestPurchasePlugin: (plugin: AppPlugin) => void;
}

const OBD_CODES = [
  {
    code: "P0351",
    system: "Ignition",
    meaning: "Ignition Coil A Primary/Secondary Circuit",
    check: "Check +12V IG2 feed, IGT trigger pulse (5V), and coil ground wire.",
  },
  {
    code: "P0230",
    system: "Fuel",
    meaning: "Fuel Pump Primary Circuit Malfunction",
    check: "Inspect FI Main fuse, Fuel Pump relay Pin 86 ECM ground, and tank plug.",
  },
  {
    code: "P0562",
    system: "Charging",
    meaning: "System Voltage Low",
    check: "Test alternator B+ output (13.8-14.4V), IG fuse, and battery earth strap.",
  },
  {
    code: "P16BB",
    system: "Hybrid / Honda",
    meaning: "Battery Sensor LIN Communication Error",
    check: "Check 2-pin IBS sensor wire on battery negative terminal for open/corrosion.",
  },
  {
    code: "U0100",
    system: "CAN Bus",
    meaning: "Lost Communication with ECM / PCM",
    check: "Measure 60 Ohms across OBD pins 6 & 14 (CAN-H / CAN-L) and check ECM +B.",
  },
];

export function PluginDrawer({
  plugins,
  user,
  onClose,
  onRequestPurchasePlugin,
}: PluginDrawerProps) {
  const enabledPlugins = plugins.filter((p) => p.enabled);
  const [activePluginId, setActivePluginId] = useState<string>(
    enabledPlugins[0]?.id ?? ""
  );

  // Wire calculator state
  const [voltage, setVoltage] = useState<12 | 24>(12);
  const [amps, setAmps] = useState(15);
  const [lengthMeters, setLengthMeters] = useState(3);

  // OBD search state
  const [obdQuery, setObdQuery] = useState("");

  const activePlugin = enabledPlugins.find((p) => p.id === activePluginId) ?? enabledPlugins[0];

  const hasPluginAccess =
    !activePlugin?.isPaid ||
    user.role === "admin" ||
    user.purchasedPluginIds.includes(activePlugin.id);

  // Wire gauge calculation (2-way copper resistivity ~0.0175 Ohm*mm2/m)
  const requiredAreaMm2 = (2 * lengthMeters * amps * 0.0175) / (voltage * 0.03);
  const recommendedGauge =
    requiredAreaMm2 <= 0.75
      ? "0.75 mm² (18 AWG) • Max ~10A"
      : requiredAreaMm2 <= 1.5
      ? "1.5 mm² (16 AWG) • Max ~16A"
      : requiredAreaMm2 <= 2.5
      ? "2.5 mm² (14 AWG) • Max ~25A"
      : requiredAreaMm2 <= 4.0
      ? "4.0 mm² (12 AWG) • Max ~35A"
      : requiredAreaMm2 <= 6.0
      ? "6.0 mm² (10 AWG) • Max ~50A"
      : "10.0+ mm² (8 AWG or thicker)";

  const filteredObd = OBD_CODES.filter(
    (c) =>
      c.code.toLowerCase().includes(obdQuery.toLowerCase()) ||
      c.meaning.toLowerCase().includes(obdQuery.toLowerCase()) ||
      c.system.toLowerCase().includes(obdQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <PlugZap className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Technician Apps &amp; Plugins</h2>
              <p className="text-[11px] text-slate-400">
                Modular offline tools • Admin can add/toggle plugins anytime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Plugin tabs */}
        <div className="p-3 border-b border-slate-800 flex flex-wrap gap-2 bg-slate-950/40">
          {enabledPlugins.map((plugin) => (
            <button
              key={plugin.id}
              type="button"
              onClick={() => setActivePluginId(plugin.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border ${
                activePlugin?.id === plugin.id
                  ? "bg-sky-500 text-slate-950 border-sky-400"
                  : "bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white"
              }`}
            >
              {plugin.kind === "wire-calculator" && <Calculator className="w-3.5 h-3.5" />}
              {plugin.kind === "relay-guide" && <Cpu className="w-3.5 h-3.5" />}
              {plugin.kind === "obd-lookup" && <Activity className="w-3.5 h-3.5" />}
              {plugin.kind === "custom-tool" && <PlugZap className="w-3.5 h-3.5" />}
              {plugin.name}
              {plugin.isPaid && !user.purchasedPluginIds.includes(plugin.id) && user.role !== "admin" && (
                <Lock className="w-3 h-3 text-amber-400" />
              )}
            </button>
          ))}
        </div>

        {/* Plugin workspace */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!activePlugin ? (
            <div className="text-xs text-slate-400 text-center py-10">
              No plugins enabled. Admin can enable or add plugins in Admin Studio.
            </div>
          ) : !hasPluginAccess ? (
            <div className="rounded-2xl border border-amber-500/40 bg-slate-950 p-6 text-center space-y-3">
              <Lock className="w-8 h-8 text-amber-400 mx-auto" />
              <h3 className="text-base font-bold text-white">{activePlugin.name}</h3>
              <p className="text-xs text-slate-400">{activePlugin.description}</p>
              <button
                type="button"
                onClick={() => onRequestPurchasePlugin(activePlugin)}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Unlock Plugin — LKR {activePlugin.priceLkr.toLocaleString()}
              </button>
            </div>
          ) : (
            <>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <h3 className="text-sm font-bold text-white">{activePlugin.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{activePlugin.description}</p>
              </div>

              {activePlugin.kind === "wire-calculator" && (
                <div className="space-y-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">System</label>
                      <select
                        value={voltage}
                        onChange={(e) => setVoltage(Number(e.target.value) as 12 | 24)}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value={12}>12V (Car/Van)</option>
                        <option value={24}>24V (Truck/Bus)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Load (Amps)</label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={amps}
                        onChange={(e) => setAmps(Math.max(1, Number(e.target.value)))}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Length (m)</label>
                      <input
                        type="number"
                        min={0.5}
                        max={30}
                        step={0.5}
                        value={lengthMeters}
                        onChange={(e) => setLengthMeters(Math.max(0.5, Number(e.target.value)))}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30">
                    <div className="text-[11px] text-sky-300 uppercase font-semibold">
                      Recommended Wire Size (&lt;3% Voltage Drop)
                    </div>
                    <div className="text-base font-bold text-white mt-1">
                      {recommendedGauge}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Calculated min cross-section: {requiredAreaMm2.toFixed(2)} mm² • Suggested Fuse:{" "}
                      <span className="text-amber-300 font-semibold">
                        {Math.ceil(amps * 1.25)}A
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activePlugin.kind === "relay-guide" && (
                <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs">
                  <div className="font-bold text-sky-300">ISO Standard Automotive Relay Pins</div>
                  <div className="grid gap-2">
                    {[
                      { pin: "Pin 30", role: "Common Power Input (+12V from Fused Battery)" },
                      { pin: "Pin 85", role: "Relay Coil Ground (or Trigger -)" },
                      { pin: "Pin 86", role: "Relay Coil Positive (+12V Switch / Trigger +)" },
                      { pin: "Pin 87", role: "Normally Open (NO) Output -> Connects to 30 when ON" },
                      { pin: "Pin 87a", role: "Normally Closed (NC) Output (5-pin relays only)" },
                    ].map((row) => (
                      <div
                        key={row.pin}
                        className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-900 border border-slate-800"
                      >
                        <span className="font-mono font-bold text-amber-300 shrink-0">
                          {row.pin}
                        </span>
                        <span className="text-slate-300">{row.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activePlugin.kind === "obd-lookup" && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={obdQuery}
                    onChange={(e) => setObdQuery(e.target.value)}
                    placeholder="Type code e.g. P0351, CAN, Fuel..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                  <div className="space-y-2">
                    {filteredObd.map((item) => (
                      <div
                        key={item.code}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-amber-300">{item.code}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {item.system}
                          </span>
                        </div>
                        <div className="font-semibold text-white">{item.meaning}</div>
                        <div className="text-slate-400">{item.check}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activePlugin.kind === "custom-tool" && (
                <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs">
                  <div className="text-emerald-300 font-semibold">Custom Admin Module</div>
                  <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                    {activePlugin.customContent || "Custom technician guide module."}
                  </p>
                  {activePlugin.externalUrl && (
                    <a
                      href={activePlugin.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sky-400 hover:underline font-medium"
                    >
                      Open External Tool <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
