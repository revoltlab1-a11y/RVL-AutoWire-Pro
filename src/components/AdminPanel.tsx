"use client";

import { useState } from "react";
import {
  FolderPlus,
  ImagePlus,
  Layers,
  PlugZap,
  Plus,
  Save,
  Sliders,
  Trash2,
  X,
} from "lucide-react";
import type {
  AppConfig,
  AppPlugin,
  ConnectionStep,
  VehicleCategory,
  WiringDiagram,
} from "@/types/autowire";

interface AdminPanelProps {
  categories: VehicleCategory[];
  diagrams: WiringDiagram[];
  plugins: AppPlugin[];
  config: AppConfig;
  adminUsername: string;
  onClose: () => void;
  onSaveDiagram: (diagram: WiringDiagram) => Promise<void>;
  onDeleteDiagram: (id: string) => Promise<void>;
  onSaveCategory: (cat: VehicleCategory) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onSavePlugin: (plugin: AppPlugin) => Promise<void>;
  onDeletePlugin: (id: string) => Promise<void>;
  onSaveConfig: (config: AppConfig) => Promise<void>;
}

type AdminTab = "upload" | "categories" | "plugins" | "customize";

function makeBlueprintFallback(title: string, model: string, system: string): string {
  const safeTitle = title.replace(/[<>&]/g, "");
  const safeModel = model.replace(/[<>&]/g, "");
  const safeSys = system.replace(/[<>&]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="800" height="420">
    <rect width="800" height="420" fill="#0f172a"/>
    <rect x="24" y="24" width="752" height="372" rx="14" fill="#111827" stroke="#38bdf8" stroke-width="2"/>
    <text x="50" y="75" fill="#38bdf8" font-family="monospace" font-size="20" font-weight="bold">${safeModel} — ${safeSys}</text>
    <text x="50" y="115" fill="#f8fafc" font-family="monospace" font-size="16">${safeTitle}</text>
    <text x="50" y="165" fill="#94a3b8" font-family="monospace" font-size="13">Admin-uploaded schematic blueprint (See connection pinout table below)</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function AdminPanel({
  categories,
  diagrams,
  plugins,
  config,
  adminUsername,
  onClose,
  onSaveDiagram,
  onDeleteDiagram,
  onSaveCategory,
  onDeleteCategory,
  onSavePlugin,
  onDeletePlugin,
  onSaveConfig,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>("upload");
  const [toast, setToast] = useState("");

  // Upload diagram form
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [system, setSystem] = useState("Ignition & ECU");
  const [mediaType, setMediaType] = useState<"diagram" | "photo">("diagram");
  const [summary, setSummary] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [priceLkr, setPriceLkr] = useState(500);
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [connections, setConnections] = useState<ConnectionStep[]>([
    {
      pinOrWire: "Pin 1 (+B)",
      color: "Red / Black",
      colorHex: "#ef4444",
      destination: "Main Relay 15A",
      note: "12V with ignition ON",
    },
  ]);

  // New Category state
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [chassisOrEngine, setChassisOrEngine] = useState("");

  // New Plugin state
  const [pluginName, setPluginName] = useState("");
  const [pluginDesc, setPluginDesc] = useState("");
  const [pluginContent, setPluginContent] = useState("");
  const [pluginPaid, setPluginPaid] = useState(false);
  const [pluginPrice, setPluginPrice] = useState(400);

  // Customize App state
  const [appName, setAppName] = useState(config.appName);
  const [tagline, setTagline] = useState(config.tagline);
  const [announcement, setAnnouncement] = useState(config.announcement);
  const [menuLabel, setMenuLabel] = useState("");
  const [menuTag, setMenuTag] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const rawDataUrl = reader.result;
      if (file.type === "image/svg+xml" || rawDataUrl.length < 350_000) {
        setImageDataUrl(rawDataUrl);
        return;
      }
      // Compress large raster photos so they sync quickly to Cloud Firestore & IndexedDB
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setImageDataUrl(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setImageDataUrl(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => setImageDataUrl(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  }

  async function handleCreateDiagram(e: React.FormEvent) {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId) ?? categories[0];
    if (!cat) {
      showToast("Please create a vehicle category first.");
      return;
    }

    const finalImage =
      imageDataUrl || makeBlueprintFallback(title, `${cat.make} ${cat.model}`, system);

    const newDiag: WiringDiagram = {
      id: `diag-${Date.now()}`,
      title: title.trim(),
      categoryId: cat.id,
      make: cat.make,
      model: cat.model,
      system,
      summary: summary.trim() || `${cat.make} ${cat.model} ${system} wiring details.`,
      imageDataUrl: finalImage,
      mediaType,
      connections: connections.filter((c) => c.pinOrWire.trim() !== ""),
      tags: tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      isPaid,
      priceLkr: isPaid ? Math.max(100, priceLkr) : 0,
      uploadedBy: adminUsername,
      createdAt: new Date().toISOString(),
      cachedOffline: true,
    };

    await onSaveDiagram(newDiag);
    setTitle("");
    setSummary("");
    setTagsInput("");
    setImageDataUrl("");
    showToast("Diagram uploaded & cached for offline users!");
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!make.trim() || !model.trim()) return;
    const newCat: VehicleCategory = {
      id: `cat-${Date.now()}`,
      make: make.trim(),
      model: model.trim(),
      chassisOrEngine: chassisOrEngine.trim() || "Standard",
      icon: "Car",
      order: categories.length + 1,
    };
    await onSaveCategory(newCat);
    setMake("");
    setModel("");
    setChassisOrEngine("");
    showToast("Vehicle model category added!");
  }

  async function handleCreatePlugin(e: React.FormEvent) {
    e.preventDefault();
    if (!pluginName.trim()) return;
    const newPlugin: AppPlugin = {
      id: `plugin-${Date.now()}`,
      name: pluginName.trim(),
      description: pluginDesc.trim() || "Custom Admin technician plugin.",
      kind: "custom-tool",
      enabled: true,
      isPaid: pluginPaid,
      priceLkr: pluginPaid ? Math.max(100, pluginPrice) : 0,
      iconName: "PlugZap",
      customContent: pluginContent.trim(),
    };
    await onSavePlugin(newPlugin);
    setPluginName("");
    setPluginDesc("");
    setPluginContent("");
    showToast("Custom plugin installed!");
  }

  async function handleSaveBranding(e: React.FormEvent) {
    e.preventDefault();
    await onSaveConfig({
      ...config,
      appName: appName.trim() || "RVL AutoWire Pro",
      tagline: tagline.trim(),
      announcement: announcement.trim(),
    });
    showToast("Web customization saved!");
  }

  async function handleAddMenuItem() {
    if (!menuLabel.trim() || !menuTag.trim()) return;
    const nextConfig: AppConfig = {
      ...config,
      customMenuItems: [
        ...config.customMenuItems,
        {
          id: `menu-${Date.now()}`,
          label: menuLabel.trim(),
          filterTag: menuTag.trim(),
          enabled: true,
        },
      ],
    };
    await onSaveConfig(nextConfig);
    setMenuLabel("");
    setMenuTag("");
    showToast("Menu shortcut added!");
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
      <div className="w-full max-w-5xl max-h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950 border-b border-slate-800">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Admin-Only Studio
            </div>
            <h2 className="text-lg font-bold text-white">
              Upload Diagrams, Categories &amp; Custom Plugins
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 px-5 py-3 bg-slate-950/60 border-b border-slate-800">
          {[
            { id: "upload", label: "Upload Diagram / Photo", icon: ImagePlus },
            { id: "categories", label: "Vehicle Categories", icon: Layers },
            { id: "plugins", label: "Apps & Plugins", icon: PlugZap },
            { id: "customize", label: "Customize Web & Menus", icon: Sliders },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border ${
                  tab === item.id
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-slate-800 text-slate-300 border-slate-700 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
          {toast && (
            <span className="ml-auto text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
              {toast}
            </span>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {tab === "upload" && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateDiagram} className="lg:col-span-7 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Diagram Title *</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Toyota Premio Starter Relay"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      Vehicle Model Category *
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.make} — {c.model} ({c.chassisOrEngine})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">System</label>
                    <input
                      type="text"
                      value={system}
                      onChange={(e) => setSystem(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Media Type</label>
                    <select
                      value={mediaType}
                      onChange={(e) => setMediaType(e.target.value as "diagram" | "photo")}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="diagram">Wiring Diagram</option>
                      <option value="photo">Workshop Photo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      Search Tags (comma)
                    </label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="starter, relay, fuse"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Upload Wiring Diagram / Photo Image (Saved Offline)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-sky-500 file:text-slate-950 file:font-bold cursor-pointer bg-slate-950 border border-slate-700 rounded-xl p-1.5"
                  />
                  {imageDataUrl && (
                    <div className="mt-2 text-[11px] text-emerald-400">
                      Image loaded and ready for offline storage!
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Technician Notes / Summary
                  </label>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Explain how connections work and quick diagnostic steps..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>

                {/* Connections */}
                <div className="space-y-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-300">
                      Wire Connection Steps
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConnections((prev) => [
                          ...prev,
                          {
                            pinOrWire: "",
                            color: "",
                            colorHex: "#38bdf8",
                            destination: "",
                            note: "",
                          },
                        ])
                      }
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Pin/Wire
                    </button>
                  </div>
                  {connections.map((conn, idx) => (
                    <div key={idx} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        placeholder="Pin / Wire"
                        value={conn.pinOrWire}
                        onChange={(e) => {
                          const copy = [...connections];
                          copy[idx].pinOrWire = e.target.value;
                          setConnections(copy);
                        }}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      />
                      <input
                        placeholder="Color"
                        value={conn.color}
                        onChange={(e) => {
                          const copy = [...connections];
                          copy[idx].color = e.target.value;
                          setConnections(copy);
                        }}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      />
                      <input
                        placeholder="Destination"
                        value={conn.destination}
                        onChange={(e) => {
                          const copy = [...connections];
                          copy[idx].destination = e.target.value;
                          setConnections(copy);
                        }}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      />
                      <input
                        placeholder="Check / Note"
                        value={conn.note}
                        onChange={(e) => {
                          const copy = [...connections];
                          copy[idx].note = e.target.value;
                          setConnections(copy);
                        }}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                      />
                    </div>
                  ))}
                </div>

                {/* Pricing */}
                <div className="flex flex-wrap items-center gap-4 bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPaid}
                      onChange={(e) => setIsPaid(e.target.checked)}
                      className="rounded"
                    />
                    Make this a Pro Paid Item (Web In-App Purchase)
                  </label>
                  {isPaid && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">LKR</span>
                      <input
                        type="number"
                        min={100}
                        value={priceLkr}
                        onChange={(e) => setPriceLkr(Number(e.target.value))}
                        className="w-24 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                  Publish Diagram / Photo
                </button>
              </form>

              {/* Existing Diagrams List */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-xs font-bold text-slate-300">
                  Published Diagrams ({diagrams.length})
                </div>
                <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                  {diagrams.map((d) => (
                    <div
                      key={d.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {d.title}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {d.make} • {d.model} •{" "}
                          {d.isPaid ? `LKR ${d.priceLkr}` : "Free"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteDiagram(d.id)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                        title="Delete diagram"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "categories" && (
            <div className="grid md:grid-cols-2 gap-6">
              <form
                onSubmit={handleCreateCategory}
                className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4"
              >
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-sky-400" />
                  Add Vehicle Model Category
                </div>
                <input
                  required
                  placeholder="Vehicle Make (e.g. Toyota, Mitsubishi)"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <input
                  required
                  placeholder="Model Name (e.g. Prius ZVW30)"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <input
                  placeholder="Engine / Chassis Code (e.g. 2ZR-FXE)"
                  value={chassisOrEngine}
                  onChange={(e) => setChassisOrEngine(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Add to Category Menu
                </button>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300">
                  Active Vehicle Model Categories ({categories.length})
                </div>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">
                        {cat.make} — {cat.model}
                      </div>
                      <div className="text-[11px] text-slate-400">{cat.chassisOrEngine}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "plugins" && (
            <div className="grid md:grid-cols-2 gap-6">
              <form
                onSubmit={handleCreatePlugin}
                className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4"
              >
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <PlugZap className="w-4 h-4 text-amber-400" />
                  Install New Custom App / Plugin
                </div>
                <input
                  required
                  placeholder="Plugin Name (e.g. Alternator Pinout Guide)"
                  value={pluginName}
                  onChange={(e) => setPluginName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <input
                  placeholder="Short Description"
                  value={pluginDesc}
                  onChange={(e) => setPluginDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <textarea
                  rows={4}
                  placeholder="Plugin content / checklist / technician instructions..."
                  value={pluginContent}
                  onChange={(e) => setPluginContent(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pluginPaid}
                      onChange={(e) => setPluginPaid(e.target.checked)}
                    />
                    Paid Pro Plugin
                  </label>
                  {pluginPaid && (
                    <input
                      type="number"
                      min={100}
                      value={pluginPrice}
                      onChange={(e) => setPluginPrice(Number(e.target.value))}
                      className="w-24 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  )}
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Add Plugin to App
                </button>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300">
                  Installed Apps &amp; Plugins ({plugins.length})
                </div>
                {plugins.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {p.kind} • {p.isPaid ? `LKR ${p.priceLkr}` : "Free"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSavePlugin({ ...p, enabled: !p.enabled })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          p.enabled
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {p.enabled ? "Enabled" : "Disabled"}
                      </button>
                      {p.kind === "custom-tool" && (
                        <button
                          type="button"
                          onClick={() => onDeletePlugin(p.id)}
                          className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "customize" && (
            <div className="grid md:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveBranding}
                className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4"
              >
                <div className="text-sm font-bold text-white">App Branding &amp; Banner</div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">App Name</label>
                  <input
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Tagline</label>
                  <input
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Top Notice</label>
                  <input
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save Customization
                </button>
              </form>

              <div className="space-y-3 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="text-sm font-bold text-white">
                  Custom Quick-Filter Menu Items
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Menu Label (e.g. Hybrid)"
                    value={menuLabel}
                    onChange={(e) => setMenuLabel(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <input
                    placeholder="Filter Keyword"
                    value={menuTag}
                    onChange={(e) => setMenuTag(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddMenuItem}
                    className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-2">
                  {config.customMenuItems.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">{m.label}</span>
                        <span className="text-slate-400 ml-2">({m.filterTag})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveConfig({
                            ...config,
                            customMenuItems: config.customMenuItems.filter(
                              (item) => item.id !== m.id
                            ),
                          })
                        }
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
