import { useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  BusinessData,
  GeneratedCopy,
  PresetClient,
  PromptTemplatesJson,
  SavedDraft,
  ToneKey,
} from "../types";
import {
  TONE_LABELS,
  VARIATION_ANGLES,
  assemblePrompt,
  detectMissingInfo,
  exportAsMarkdown,
  exportAsStandaloneHtml,
  normalizeTone,
} from "../utils/copyEngine";

interface CopywriterStudioProps {
  presets: PresetClient[];
  activePresetId: string | null;
  templates: PromptTemplatesJson | null;
  businessData: BusinessData;
  generatedCopy: GeneratedCopy | null;
  loading: boolean;
  variationIndex: number;
  savedDrafts: SavedDraft[];
  onSelectPreset: (preset: PresetClient) => void;
  onUpdateBusiness: (next: BusinessData) => void;
  onUpdateCopy: (next: GeneratedCopy) => void;
  onGenerate: (module: "all" | "homepage" | "services" | "cta" | "tone", tone?: ToneKey, nextVar?: number) => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (index: number) => void;
  onOpenWebsite: () => void;
  onNotify: (msg: string) => void;
}

type StudioTab = "homepage" | "services" | "cta" | "prompts" | "export";

const CATEGORIES = [
  "Cafe & Restaurant",
  "Beauty Salon & Spa",
  "Sweet Shop & Bakery",
  "Clinic & Diagnostic Centre",
  "Coaching & Educational Institute",
  "Xerox & Printing Centre",
  "Digital Marketing Agency",
  "Freelancer & Small Business",
];

export function CopywriterStudio({
  presets,
  activePresetId,
  templates,
  businessData,
  generatedCopy,
  loading,
  variationIndex,
  savedDrafts,
  onSelectPreset,
  onUpdateBusiness,
  onUpdateCopy,
  onGenerate,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onOpenWebsite,
  onNotify,
}: CopywriterStudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("homepage");
  const [promptKey, setPromptKey] = useState<string>("masterPrompt");

  const missingList = generatedCopy?.missingInfoChecklist?.length
    ? generatedCopy.missingInfoChecklist
    : detectMissingInfo(businessData);

  const setField = <K extends keyof BusinessData>(key: K, val: BusinessData[K]) => {
    onUpdateBusiness({ ...businessData, [key]: val });
  };

  const handleBriefUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const parsed: Partial<BusinessData> = {};
      try {
        const json = JSON.parse(text);
        if (json && typeof json === "object") Object.assign(parsed, json);
      } catch {
        const keyMap: Record<string, keyof BusinessData> = {
          "business name": "businessName",
          name: "businessName",
          category: "businessCategory",
          location: "businessLocation",
          address: "businessLocation",
          description: "businessDescription",
          services: "servicesOffered",
          "target audience": "targetAudience",
          usp: "usp",
          benefits: "customerBenefits",
          tone: "brandTone",
          contact: "contactInfo",
          hours: "workingHours",
          pricing: "pricingInfo",
          offers: "specialOffers",
          experience: "businessExperience",
        };
        text.split(/\r?\n/).forEach((line) => {
          const idx = line.indexOf(":");
          if (idx === -1) return;
          const k = line.slice(0, idx).trim().toLowerCase();
          const v = line.slice(idx + 1).trim();
          if (keyMap[k] && v) (parsed as Record<string, string>)[keyMap[k]] = v;
        });
      }
      if (!Object.keys(parsed).length) {
        onNotify("No structured fields detected in that file.");
        return;
      }
      onUpdateBusiness({ ...businessData, ...parsed });
      onNotify(`Imported brief from ${file.name}`);
    };
    reader.readAsText(file);
  };

  const copyClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} copied to clipboard.`);
    } catch {
      onNotify("Clipboard access unavailable in this browser.");
    }
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const slug = (businessData.businessName || "local-business")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

  const assembledPrompt = assemblePrompt(
    templates,
    promptKey,
    businessData,
    businessData.brandTone,
    generatedCopy,
    variationIndex
  );

  const hp = generatedCopy?.homepage;
  const svcs = generatedCopy?.servicesSection?.services || [];
  const reasons = generatedCopy?.servicesSection?.reasonsToChoose || [];
  const cta = generatedCopy?.ctaSection;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Hero Dashboard Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1f1a17] via-[#2e241f] to-[#443127] p-6 sm:p-8 text-[#faf7f2] shadow-xl grid gap-6 lg:grid-cols-[1.4fr_1fr] items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-400/15 border border-orange-300/25 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-orange-200 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Local Business Copywriting System
          </span>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight tracking-tight">
            Turn Verified Business Facts into Conversion-Ready Website Copy
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-300 max-w-2xl">
            Collect business details once, generate modular Homepage, Services &amp; CTA copy across 4 structural angles,
            shift tone by 40–50% without inventing prices or claims, and preview live with category-themed 3D scenes.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-stone-200">
            {["1. Business Info", "2. Master Prompt", "3. 40-50% Tone Shift", "4. Regenerate Angles", "5. Live 3D Website"].map(
              (step) => (
                <span key={step} className="rounded-full bg-white/10 border border-white/15 px-3 py-1">
                  {step}
                </span>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
            <span className="text-xs text-stone-300 block">Active Business</span>
            <span className="mt-1 font-semibold text-sm sm:text-base block truncate">
              {businessData.businessName || "Untitled Business"}
            </span>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
            <span className="text-xs text-stone-300 block">Active Tone</span>
            <span className="mt-1 font-semibold text-sm sm:text-base block">
              {TONE_LABELS[normalizeTone(businessData.brandTone)]}
            </span>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
            <span className="text-xs text-stone-300 block">Copy Angle</span>
            <span className="mt-1 font-semibold text-sm block truncate">
              Angle {(variationIndex % 4) + 1}/4
            </span>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
            <span className="text-xs text-stone-300 block">Saved Drafts</span>
            <span className="mt-1 font-semibold text-sm sm:text-base block">{savedDrafts.length} Saved</span>
          </div>
        </div>
      </section>

      {/* Presets Section */}
      <section className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-stone-900">
              Sample Client &amp; Multi-Business Test Cases
            </h2>
            <p className="text-sm text-stone-600">
              Start with our verified real client (Blue Tokai Coffee Roasters) or switch categories to test prompt reusability.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateBusiness({
                businessName: "",
                businessCategory: "Cafe & Restaurant",
                brandTone: "friendly",
                businessLocation: "",
                businessDescription: "",
                servicesOffered: "",
                targetAudience: "",
                usp: "",
                customerBenefits: "",
                contactInfo: "",
                workingHours: "",
                businessExperience: "",
                pricingInfo: "",
                specialOffers: "",
                email: "",
                whatsapp: "",
                customerPreferences: "",
                brandPersonality: "",
              })
            }
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            Start Blank Form
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {presets.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`text-left rounded-xl p-3.5 border transition-all ${
                  active
                    ? "border-[#b8502c] bg-[#fdf2ed] shadow-sm"
                    : "border-stone-200 bg-[#faf7f2] hover:border-stone-400 hover:bg-white"
                }`}
              >
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold mb-1.5 ${
                    preset.isRealSampleClient
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {preset.badge}
                </span>
                <span className="block font-bold text-sm text-stone-900 leading-snug">{preset.businessName}</span>
                <span className="block text-xs text-stone-500 mt-0.5">{preset.businessCategory}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Workspace */}
      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.25fr] items-start">
        {/* Left: Business Form */}
        <div className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-stone-900">Business Information</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Generated copy uses strictly what you enter here—missing items are flagged, never invented.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-stone-300 bg-[#faf7f2] p-3">
            <div>
              <span className="block text-xs font-bold text-stone-800">Import Business Brief (.txt, .md, .json)</span>
              <span className="text-[11px] text-stone-500">Prefills fields locally via FileReader API.</span>
            </div>
            <label className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-800 cursor-pointer hover:bg-stone-50">
              <Upload className="w-3.5 h-3.5" />
              Upload
              <input type="file" accept=".txt,.md,.json" onChange={handleBriefUpload} className="sr-only" />
            </label>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Business Name *</label>
              <input
                type="text"
                value={businessData.businessName}
                onChange={(e) => setField("businessName", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
                placeholder="e.g., Blue Tokai Coffee Roasters — Indiranagar"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-800 mb-1">Business Category *</label>
              <select
                value={businessData.businessCategory}
                onChange={(e) => setField("businessCategory", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white focus:border-[#b8502c] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-800 mb-1">Brand Tone *</label>
              <select
                value={businessData.brandTone}
                onChange={(e) => setField("brandTone", normalizeTone(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white focus:border-[#b8502c] focus:outline-none"
              >
                <option value="friendly">Friendly &amp; Welcoming</option>
                <option value="professional">Professional &amp; Trustworthy</option>
                <option value="confident">Confident &amp; Simple</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Business Location *</label>
              <input
                type="text"
                value={businessData.businessLocation}
                onChange={(e) => setField("businessLocation", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Business Description *</label>
              <textarea
                rows={2}
                value={businessData.businessDescription}
                onChange={(e) => setField("businessDescription", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">
                Products / Services Offered * <span className="font-normal text-stone-500">(Name | Description | Inclusions)</span>
              </label>
              <textarea
                rows={5}
                value={businessData.servicesOffered}
                onChange={(e) => setField("servicesOffered", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Target Audience *</label>
              <input
                type="text"
                value={businessData.targetAudience}
                onChange={(e) => setField("targetAudience", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Unique Selling Proposition (USP) *</label>
              <textarea
                rows={2}
                value={businessData.usp}
                onChange={(e) => setField("usp", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Customer Benefits *</label>
              <textarea
                rows={2}
                value={businessData.customerBenefits}
                onChange={(e) => setField("customerBenefits", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-800 mb-1">Contact Information *</label>
              <input
                type="text"
                value={businessData.contactInfo}
                onChange={(e) => setField("contactInfo", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#b8502c] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 border-t border-stone-200 pt-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Optional Verified Details (Never Fabricated)
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Working Hours</label>
              <input
                type="text"
                value={businessData.workingHours}
                onChange={(e) => setField("workingHours", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Business Experience</label>
              <input
                type="text"
                value={businessData.businessExperience}
                onChange={(e) => setField("businessExperience", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Verified Pricing Info</label>
              <input
                type="text"
                value={businessData.pricingInfo}
                onChange={(e) => setField("pricingInfo", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Verified Special Offers</label>
              <input
                type="text"
                value={businessData.specialOffers}
                onChange={(e) => setField("specialOffers", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                placeholder="Leave blank if none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Email</label>
              <input
                type="text"
                value={businessData.email}
                onChange={(e) => setField("email", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">WhatsApp</label>
              <input
                type="text"
                value={businessData.whatsapp}
                onChange={(e) => setField("whatsapp", e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Right: Generator, Tone Adaptation, Editor, Prompt Inspector & Exports */}
        <div className="rounded-2xl bg-white border border-stone-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-stone-900">AI Copy Generator &amp; Editor</h2>
              <p className="text-xs text-stone-500">
                Active Angle: <strong className="text-stone-800">{VARIATION_ANGLES[variationIndex % 4]}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenWebsite}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#246151] hover:bg-[#1b4b3e] px-4 py-2 text-xs font-semibold text-white shadow-sm transition"
            >
              Sync &amp; Open Live 3D Website
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onGenerate("all", businessData.brandTone, variationIndex)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#b8502c] hover:bg-[#9b3f20] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              Generate Complete Copy
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onGenerate("homepage", businessData.brandTone, variationIndex + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate Homepage
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onGenerate("services", businessData.brandTone, variationIndex + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate Services
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onGenerate("cta", businessData.brandTone, variationIndex + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate CTAs
            </button>
          </div>

          {/* Tone Adaptation Bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-[#faf7f2] p-3">
            <span className="text-xs font-bold text-stone-800 mr-1">Tone Adaptation (40–50% Rewrite):</span>
            {(["friendly", "professional", "confident"] as ToneKey[]).map((t) => {
              const active = normalizeTone(businessData.brandTone) === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onGenerate("tone", t, variationIndex)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-stone-900 text-white shadow-sm"
                      : "bg-white border border-stone-300 text-stone-700 hover:border-[#b8502c]"
                  }`}
                >
                  {TONE_LABELS[t]}
                </button>
              );
            })}
          </div>

          {loading && (
            <div className="rounded-xl bg-[#f8ebe5] border border-orange-200 px-4 py-2.5 text-xs font-semibold text-[#9b3f20]">
              Applying structured prompt engine...
            </div>
          )}

          {missingList.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              <div className="flex items-center gap-1.5 font-bold mb-1">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                Responsible AI Completeness Check (Nothing Fabricated):
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {missingList.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-1 border-b border-stone-200 overflow-x-auto">
            {(
              [
                ["homepage", "Homepage Copy"],
                ["services", "Services & Products"],
                ["cta", "CTA Sections"],
                ["prompts", "Prompt Inspector"],
                ["export", "Export & Drafts"],
              ] as [StudioTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition ${
                  activeTab === key
                    ? "border-[#b8502c] text-[#b8502c]"
                    : "border-transparent text-stone-500 hover:text-stone-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab Panels */}
          {activeTab === "homepage" && hp && generatedCopy && (
            <div className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    Hero Headline &amp; Value Proposition
                  </span>
                  <button
                    type="button"
                    onClick={() => copyClipboard(JSON.stringify(hp, null, 2), "Homepage copy")}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-stone-900"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Main Headline</label>
                  <input
                    type="text"
                    value={hp.headline}
                    onChange={(e) =>
                      onUpdateCopy({ ...generatedCopy, homepage: { ...hp, headline: e.target.value } })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Value Proposition</label>
                  <textarea
                    rows={2}
                    value={hp.valueProposition}
                    onChange={(e) =>
                      onUpdateCopy({ ...generatedCopy, homepage: { ...hp, valueProposition: e.target.value } })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Subheadline</label>
                  <textarea
                    rows={2}
                    value={hp.subheadline}
                    onChange={(e) =>
                      onUpdateCopy({ ...generatedCopy, homepage: { ...hp, subheadline: e.target.value } })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Short Introduction</label>
                  <textarea
                    rows={3}
                    value={hp.shortIntro}
                    onChange={(e) =>
                      onUpdateCopy({ ...generatedCopy, homepage: { ...hp, shortIntro: e.target.value } })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Reasons Customers Choose Us (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={hp.whyChooseUs.join("\n")}
                    onChange={(e) =>
                      onUpdateCopy({
                        ...generatedCopy,
                        homepage: { ...hp, whyChooseUs: e.target.value.split(/\r?\n/).filter(Boolean) },
                      })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Trust Statement</label>
                  <textarea
                    rows={2}
                    value={hp.trustStatement}
                    onChange={(e) =>
                      onUpdateCopy({ ...generatedCopy, homepage: { ...hp, trustStatement: e.target.value } })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Primary CTA</label>
                    <input
                      type="text"
                      value={hp.primaryCta}
                      onChange={(e) =>
                        onUpdateCopy({ ...generatedCopy, homepage: { ...hp, primaryCta: e.target.value } })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Secondary CTA</label>
                    <input
                      type="text"
                      value={hp.secondaryCta}
                      onChange={(e) =>
                        onUpdateCopy({ ...generatedCopy, homepage: { ...hp, secondaryCta: e.target.value } })
                      }
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "services" && generatedCopy && (
            <div className="space-y-3">
              {svcs.map((svc, idx) => (
                <div key={idx} className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4 space-y-2.5">
                  <span className="text-xs font-bold text-[#b8502c]">Service {idx + 1}</span>
                  <input
                    type="text"
                    value={svc.name}
                    onChange={(e) => {
                      const next = [...svcs];
                      next[idx] = { ...svc, name: e.target.value };
                      onUpdateCopy({
                        ...generatedCopy,
                        servicesSection: { ...generatedCopy.servicesSection, services: next },
                      });
                    }}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={svc.description}
                    onChange={(e) => {
                      const next = [...svcs];
                      next[idx] = { ...svc, description: e.target.value };
                      onUpdateCopy({
                        ...generatedCopy,
                        servicesSection: { ...generatedCopy.servicesSection, services: next },
                      });
                    }}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={svc.included.join(", ")}
                      onChange={(e) => {
                        const next = [...svcs];
                        next[idx] = {
                          ...svc,
                          included: e.target.value.split(",").map((x) => x.trim()).filter(Boolean),
                        };
                        onUpdateCopy({
                          ...generatedCopy,
                          servicesSection: { ...generatedCopy.servicesSection, services: next },
                        });
                      }}
                      placeholder="Inclusions (comma separated)"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={svc.pricingNote}
                      onChange={(e) => {
                        const next = [...svcs];
                        next[idx] = { ...svc, pricingNote: e.target.value };
                        onUpdateCopy({
                          ...generatedCopy,
                          servicesSection: { ...generatedCopy.servicesSection, services: next },
                        });
                      }}
                      placeholder="Verified pricing note"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              ))}
              <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4">
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Reasons to Choose (one per line)
                </label>
                <textarea
                  rows={3}
                  value={reasons.join("\n")}
                  onChange={(e) =>
                    onUpdateCopy({
                      ...generatedCopy,
                      servicesSection: {
                        ...generatedCopy.servicesSection,
                        reasonsToChoose: e.target.value.split(/\r?\n/).filter(Boolean),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {activeTab === "cta" && cta && generatedCopy && (
            <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4 space-y-3">
              {(
                [
                  ["bannerHeadline", "Action Banner Headline"],
                  ["bannerBody", "Action Banner Supporting Copy"],
                  ["contactPrompt", "Contact & Enquiry Prompt"],
                  ["bookingPrompt", "Booking / Order Prompt"],
                  ["locationCta", "Location-Based CTA"],
                  ["trustMessage", "Trust-Building Message"],
                  ["urgencyCta", "Urgency / Availability CTA"],
                ] as [keyof typeof cta, string][]
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">{label}</label>
                  <textarea
                    rows={2}
                    value={cta[field]}
                    onChange={(e) =>
                      onUpdateCopy({ ...generatedCopy, ctaSection: { ...cta, [field]: e.target.value } })
                    }
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === "prompts" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={promptKey}
                  onChange={(e) => setPromptKey(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="masterPrompt">Master Prompt</option>
                  <option value="homepagePrompt">Module 1: Homepage Prompt</option>
                  <option value="servicesPrompt">Module 2: Services Prompt</option>
                  <option value="ctaPrompt">Module 3: CTA Prompt</option>
                  <option value="toneAdaptationPrompt">Module 4: Tone Adaptation Prompt</option>
                </select>
                <button
                  type="button"
                  onClick={() => copyClipboard(assembledPrompt, "Assembled prompt")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#b8502c] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Prompt for ChatGPT / Claude / Gemini
                </button>
              </div>
              <textarea
                readOnly
                value={assembledPrompt}
                rows={14}
                className="w-full rounded-xl bg-stone-900 text-stone-100 font-mono text-xs p-4 border border-stone-700"
              />
            </div>
          )}

          {activeTab === "export" && generatedCopy && (
            <div className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4 space-y-3">
                <span className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Copy &amp; Download Website-Ready Exports
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyClipboard(exportAsMarkdown(businessData, generatedCopy), "Markdown copy")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-stone-50"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Markdown
                  </button>
                  <button
                    type="button"
                    onClick={() => copyClipboard(JSON.stringify(generatedCopy, null, 2), "JSON copy")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-stone-50"
                  >
                    <FileText className="w-3.5 h-3.5" /> Copy JSON
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(`${slug}-copy.md`, exportAsMarkdown(businessData, generatedCopy), "text/markdown")
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#b8502c] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Download className="w-3.5 h-3.5" /> Download .md
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        `${slug}-copy.json`,
                        JSON.stringify({ businessData, generatedCopy }, null, 2),
                        "application/json"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download .json
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(`${slug}-website.html`, exportAsStandaloneHtml(businessData, generatedCopy), "text/html")
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#246151] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Standalone .html
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#faf7f2] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    Saved Drafts (LocalStorage)
                  </span>
                  <button
                    type="button"
                    onClick={onSaveDraft}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Current Draft
                  </button>
                </div>
                {!savedDrafts.length ? (
                  <p className="text-xs text-stone-500">No drafts saved yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {savedDrafts.map((d, idx) => (
                      <div key={idx} className="rounded-lg border border-stone-200 bg-white p-3 space-y-2">
                        <div className="font-semibold text-sm text-stone-900 truncate">
                          {d.businessData.businessName || "Untitled"}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {d.businessData.businessCategory} • {new Date(d.savedAt).toLocaleString()}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadDraft(d)}
                            className="inline-flex items-center gap-1 rounded border border-stone-300 px-2.5 py-1 text-xs font-semibold hover:bg-stone-50"
                          >
                            <Check className="w-3 h-3" /> Load
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDraft(idx)}
                            className="inline-flex items-center gap-1 rounded border border-stone-200 px-2.5 py-1 text-xs text-stone-600 hover:text-red-700"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
