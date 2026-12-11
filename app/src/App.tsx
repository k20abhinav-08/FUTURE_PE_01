import { useCallback, useEffect, useState } from "react";
import { Globe, PenTool } from "lucide-react";
import { CopywriterStudio } from "./components/CopywriterStudio";
import { SampleWebsite } from "./components/SampleWebsite";
import type {
  BusinessData,
  GeneratedCopy,
  PresetClient,
  PromptTemplatesJson,
  SavedDraft,
  ToneKey,
} from "./types";
import { generateFallbackCopy, normalizeTone } from "./utils/copyEngine";

const ACTIVE_STORAGE_KEY = "localcopy_active_v2";
const DRAFTS_STORAGE_KEY = "localcopy_drafts_v2";

const EMPTY_BUSINESS: BusinessData = {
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
};

function normalizePreset(p: PresetClient): BusinessData {
  return {
    ...p,
    brandTone: normalizeTone(p.brandTone),
    servicesOffered: Array.isArray(p.servicesOffered)
      ? p.servicesOffered.join("\n")
      : String(p.servicesOffered || ""),
  };
}

export default function App() {
  const [viewMode, setViewMode] = useState<"studio" | "website">("studio");
  const [presets, setPresets] = useState<PresetClient[]>([]);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<PromptTemplatesJson | null>(null);
  const [businessData, setBusinessData] = useState<BusinessData>(EMPTY_BUSINESS);
  const [generatedCopy, setGeneratedCopy] = useState<GeneratedCopy | null>(null);
  const [variationIndex, setVariationIndex] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [serverBadge, setServerBadge] = useState("Checking AI Engine...");
  const [toast, setToast] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DRAFTS_STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2800);
  }, []);

  const persistActive = useCallback((biz: BusinessData, copy: GeneratedCopy | null) => {
    try {
      localStorage.setItem(ACTIVE_STORAGE_KEY, JSON.stringify({ businessData: biz, generatedCopy: copy }));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const runGenerate = useCallback(
    async (
      module: "all" | "homepage" | "services" | "cta" | "tone",
      targetTone?: ToneKey,
      nextVarIndex?: number,
      overrideBiz?: BusinessData
    ) => {
      const biz = overrideBiz || businessData;
      if (!biz.businessName.trim()) {
        showToast("Please enter a Business Name first.");
        return;
      }

      const effTone = normalizeTone(targetTone || biz.brandTone);
      const effVar = typeof nextVarIndex === "number" ? nextVarIndex : variationIndex;
      const updatedBiz = { ...biz, brandTone: effTone };
      setBusinessData(updatedBiz);
      setVariationIndex(effVar);
      setLoading(true);

      try {
        let resultCopy: Partial<GeneratedCopy> | null = null;
        let providerLabel = "client-engine";

        try {
          const res = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              module,
              businessData: updatedBiz,
              targetTone: effTone,
              existingContent: generatedCopy,
              variationIndex: effVar,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            resultCopy = data.content;
            providerLabel = data.provider || "server";
          }
        } catch {
          // Use local TypeScript fallback smoothly
        }

        if (!resultCopy) {
          resultCopy = generateFallbackCopy(module, updatedBiz, effTone, effVar);
        }

        const base = generatedCopy || generateFallbackCopy("all", updatedBiz, effTone, effVar);
        const merged: GeneratedCopy = {
          homepage: resultCopy.homepage || base.homepage,
          servicesSection: resultCopy.servicesSection || base.servicesSection,
          ctaSection: resultCopy.ctaSection || base.ctaSection,
          appliedTone: resultCopy.appliedTone || base.appliedTone,
          appliedToneKey: resultCopy.appliedToneKey || effTone,
          variationIndex: effVar,
          missingInfoChecklist: resultCopy.missingInfoChecklist || base.missingInfoChecklist,
        };

        setGeneratedCopy(merged);
        persistActive(updatedBiz, merged);
        showToast(`Copy updated (${providerLabel} • Angle ${(effVar % 4) + 1}/4).`);
      } finally {
        setLoading(false);
      }
    },
    [businessData, generatedCopy, persistActive, showToast, variationIndex]
  );

  useEffect(() => {
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.status === "ok") {
          setServerBadge(data.hasExternalKey ? `Server AI Ready (${data.aiProvider})` : "Server Prompt Engine Ready");
        } else {
          setServerBadge("Client Prompt Engine Ready");
        }
      })
      .catch(() => setServerBadge("Client Prompt Engine Ready"));

    Promise.all([
      fetch("./prompts/prompt-templates.json").then((r) => r.json()),
      fetch("./data/business-presets.json").then((r) => r.json()),
    ])
      .then(([tplJson, presetJson]) => {
        setTemplates(tplJson);
        const list: PresetClient[] = presetJson.presets || [];
        setPresets(list);

        let restored = false;
        try {
          const saved = JSON.parse(localStorage.getItem(ACTIVE_STORAGE_KEY) || "null");
          if (saved?.businessData?.businessName) {
            setBusinessData(saved.businessData);
            setGeneratedCopy(
              saved.generatedCopy || generateFallbackCopy("all", saved.businessData, saved.businessData.brandTone, 0)
            );
            restored = true;
          }
        } catch {
          // Ignore parse errors
        }

        if (!restored && list.length) {
          const first = list[0];
          const normalized = normalizePreset(first);
          setActivePresetId(first.id);
          setBusinessData(normalized);
          const initialCopy = generateFallbackCopy("all", normalized, normalized.brandTone, 0);
          setGeneratedCopy(initialCopy);
          persistActive(normalized, initialCopy);
        }
      })
      .catch(() => showToast("Could not load preset files."));
  }, [persistActive, showToast]);

  const handleSelectPreset = (preset: PresetClient) => {
    const normalized = normalizePreset(preset);
    setActivePresetId(preset.id);
    setBusinessData(normalized);
    runGenerate("all", normalized.brandTone, 0, normalized);
  };

  const handleUpdateBusiness = (next: BusinessData) => {
    setBusinessData(next);
    persistActive(next, generatedCopy);
  };

  const handleUpdateCopy = (next: GeneratedCopy) => {
    setGeneratedCopy(next);
    persistActive(businessData, next);
  };

  const handleSaveDraft = () => {
    if (!generatedCopy) return;
    const nextDrafts: SavedDraft[] = [
      { businessData, generatedCopy, savedAt: new Date().toISOString() },
      ...savedDrafts,
    ].slice(0, 15);
    setSavedDrafts(nextDrafts);
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(nextDrafts));
    showToast("Draft saved locally.");
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    setActivePresetId(null);
    setBusinessData(draft.businessData);
    setGeneratedCopy(draft.generatedCopy);
    persistActive(draft.businessData, draft.generatedCopy);
    showToast(`Loaded draft: ${draft.businessData.businessName}`);
  };

  const handleDeleteDraft = (index: number) => {
    const next = savedDrafts.filter((_, i) => i !== index);
    setSavedDrafts(next);
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
    showToast("Draft deleted.");
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] font-sans text-stone-900">
      {viewMode === "studio" && (
        <header className="sticky top-0 z-40 bg-[#faf7f2]/90 backdrop-blur-md border-b border-stone-200">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#b8502c] to-[#d67449] text-white font-serif font-bold text-lg grid place-items-center shadow-sm">
                LC
              </div>
              <div>
                <div className="font-bold text-sm sm:text-base">LocalCopy AI Studio</div>
                <div className="text-xs text-stone-500">React + Vite + Tailwind + Three.js</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                {serverBadge}
              </span>

              <div className="inline-flex rounded-xl bg-stone-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("studio")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-stone-900 shadow-sm"
                >
                  <PenTool className="w-3.5 h-3.5" /> Copywriter Studio
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("website")}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-stone-950"
                >
                  <Globe className="w-3.5 h-3.5" /> Live 3D Website
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      {viewMode === "studio" ? (
        <CopywriterStudio
          presets={presets}
          activePresetId={activePresetId}
          templates={templates}
          businessData={businessData}
          generatedCopy={generatedCopy}
          loading={loading}
          variationIndex={variationIndex}
          savedDrafts={savedDrafts}
          onSelectPreset={handleSelectPreset}
          onUpdateBusiness={handleUpdateBusiness}
          onUpdateCopy={handleUpdateCopy}
          onGenerate={(mod, tone, nextVar) => runGenerate(mod, tone, nextVar)}
          onSaveDraft={handleSaveDraft}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
          onOpenWebsite={() => setViewMode("website")}
          onNotify={showToast}
        />
      ) : (
        <SampleWebsite
          presets={presets}
          studioBusiness={businessData}
          studioCopy={generatedCopy}
          onBackToStudio={() => setViewMode("studio")}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-stone-900 text-white px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
