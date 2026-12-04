import { useState } from "react";
import { BookOpen, Lock, X } from "lucide-react";
import { COUNCIL_RULES, ConceptEntry } from "../types/game";

interface FieldGuideModalProps {
  open: boolean;
  concepts: ConceptEntry[];
  onClose: () => void;
}

export function FieldGuideModal({
  open,
  concepts,
  onClose,
}: FieldGuideModalProps) {
  const [tab, setTab] = useState<"concepts" | "council">("concepts");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Surviving AI Surfer AI Field Guide"
    >
      <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121B20] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
              AI Survival Field Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Field Guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="inline-flex gap-1 rounded-xl border border-white/10 bg-[#0E1418] p-1">
          <button
            type="button"
            onClick={() => setTab("concepts")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "concepts"
                ? "bg-amber-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            AI Concepts ({concepts.filter((c) => c.unlocked).length}/{concepts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("council")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "council"
                ? "bg-amber-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Deprecation Council & Prompt Duel Rules
          </button>
        </div>

        {tab === "concepts" ? (
          <div className="space-y-4">
            {concepts.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-white/10 bg-[#162026] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-amber-400">
                    Day {c.day} Concept
                  </span>
                  {!c.unlocked && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Lock className="w-3.5 h-3.5" />
                      Play to unlock
                    </span>
                  )}
                </div>
                <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
                  {c.title}
                </h3>
                <p className="text-xs text-teal-300 font-medium">{c.tagline}</p>
                <p className="text-sm text-slate-300 leading-relaxed pt-1">
                  {c.summary}
                </p>
                <p className="text-xs text-slate-400 pt-1">
                  Rule of Thumb: {c.keyTakeaway}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {COUNCIL_RULES.map((rule) => (
              <div
                key={rule.title}
                className="rounded-xl border border-white/10 bg-[#162026] p-5 space-y-1.5"
              >
                <h3 className="font-display text-base font-bold text-amber-300">
                  {rule.title}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {rule.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
