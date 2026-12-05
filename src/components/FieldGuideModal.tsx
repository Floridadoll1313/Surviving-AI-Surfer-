import { useState } from "react";
import { ArrowLeft, BookOpen, Gamepad2, Lock, Play, X } from "lucide-react";
import { COUNCIL_RULES, ConceptEntry } from "../types/game";
import { GradientDescentChallenge } from "./challenges/GradientDescentChallenge";
import { DataScrambleChallenge } from "./challenges/DataScrambleChallenge";
import { TemperatureChallenge } from "./challenges/TemperatureChallenge";
import { PromptRelayChallenge } from "./challenges/PromptRelayChallenge";
import { AgentRouterChallenge } from "./challenges/AgentRouterChallenge";
import { FinalShowdownChallenge } from "./challenges/FinalShowdownChallenge";
import { PromptInjectionChallenge } from "./challenges/PromptInjectionChallenge";

interface FieldGuideModalProps {
  open: boolean;
  concepts: ConceptEntry[];
  authToken?: string | null;
  isMember?: boolean;
  onOpenMembers?: () => void;
  onClose: () => void;
}

export function FieldGuideModal({
  open,
  concepts,
  authToken = null,
  isMember = false,
  onOpenMembers,
  onClose,
}: FieldGuideModalProps) {
  const [tab, setTab] = useState<"concepts" | "council" | "arcade">("concepts");
  const [activeTrialId, setActiveTrialId] = useState<string | null>(null);
  const [trialOutcome, setTrialOutcome] = useState<{
    won: boolean;
    summary: string;
  } | null>(null);
  const [completedPractice, setCompletedPractice] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const canPracticeConcept = (concept: ConceptEntry) =>
    concept.id === "gradient-descent" || isMember;

  const handleLaunchTrial = (concept: ConceptEntry) => {
    if (!canPracticeConcept(concept)) {
      if (onOpenMembers) {
        onClose();
        onOpenMembers();
      }
      return;
    }
    setTrialOutcome(null);
    setActiveTrialId(concept.id);
    setTab("arcade");
  };

  const handleTrialDone = (conceptId: string, won: boolean, summary: string) => {
    setTrialOutcome({ won, summary });
    if (won) {
      setCompletedPractice((prev) => ({ ...prev, [conceptId]: true }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Surviving AI Surfer AI Field Guide and Challenge Arcade"
    >
      <div className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121B20] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
              AI Survival Field Guide &amp; Challenge Arcade
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTrialId(null);
              setTrialOutcome(null);
              onClose();
            }}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Field Guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#0E1418] p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTrialId(null);
              setTab("concepts");
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === "concepts"
                ? "bg-amber-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            AI Concepts ({concepts.filter((c) => c.unlocked).length}/{concepts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("arcade")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === "arcade"
                ? "bg-amber-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            Challenge Arcade
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTrialId(null);
              setTab("council");
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === "council"
                ? "bg-amber-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Council &amp; Duel Rules
          </button>
        </div>

        {tab === "concepts" && (
          <div className="space-y-4">
            {concepts.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-white/10 bg-[#162026] p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-amber-400">
                    Day {c.day} Concept
                  </span>
                  <div className="flex items-center gap-3">
                    {!c.unlocked && (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Lock className="w-3.5 h-3.5" />
                        Play to unlock in season
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleLaunchTrial(c)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 cursor-pointer whitespace-nowrap"
                    >
                      {canPracticeConcept(c) ? (
                        <>
                          <Play className="w-3 h-3" />
                          Practice Trial
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          Members Arcade
                        </>
                      )}
                    </button>
                  </div>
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
        )}

        {tab === "arcade" && (
          <div className="space-y-4">
            {!activeTrialId ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {concepts.map((c) => {
                  const allowed = canPracticeConcept(c);
                  const mastered = completedPractice[c.id] || c.unlocked;
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-white/10 bg-[#162026] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-amber-400 font-medium">
                            Day {c.day} · {allowed ? "Practice Ready" : "Members Area"}
                          </span>
                          {mastered && (
                            <span className="text-teal-300 font-semibold">
                              Cleared
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#F4F1EA]">
                          {c.title}
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {c.tagline}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLaunchTrial(c)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                      >
                        {allowed ? (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Launch Sandbox Trial
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Unlock in Members Area
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTrialId(null);
                      setTrialOutcome(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Challenge Arcade
                  </button>
                  <span className="text-xs text-teal-300 font-medium">
                    Sandbox Mode (Does not alter active season)
                  </span>
                </div>

                {trialOutcome && (
                  <div
                    className={`rounded-xl border p-4 text-sm ${
                      trialOutcome.won
                        ? "border-teal-500/40 bg-[#142326] text-teal-200"
                        : "border-amber-500/40 bg-[#241E16] text-amber-200"
                    }`}
                  >
                    <p className="font-semibold">
                      {trialOutcome.won
                        ? "Practice Trial Cleared!"
                        : "Practice Run Complete — Try Again Anytime"}
                    </p>
                    <p className="text-xs mt-1">{trialOutcome.summary}</p>
                  </div>
                )}

                {activeTrialId === "gradient-descent" && (
                  <GradientDescentChallenge
                    onComplete={(won, sum) =>
                      handleTrialDone("gradient-descent", won, sum)
                    }
                  />
                )}
                {activeTrialId === "data-hygiene" && (
                  <DataScrambleChallenge
                    onComplete={(won, sum) =>
                      handleTrialDone("data-hygiene", won, sum)
                    }
                  />
                )}
                {activeTrialId === "temperature-sampling" && (
                  <TemperatureChallenge
                    onComplete={(won, sum) =>
                      handleTrialDone("temperature-sampling", won, sum)
                    }
                  />
                )}
                {activeTrialId === "prompt-engineering" && (
                  <PromptRelayChallenge
                    authToken={authToken}
                    onComplete={(won, sum) =>
                      handleTrialDone("prompt-engineering", won, sum)
                    }
                  />
                )}
                {activeTrialId === "prompt-injection" && (
                  <PromptInjectionChallenge
                    authToken={authToken}
                    onComplete={(won, score) =>
                      handleTrialDone(
                        "prompt-injection",
                        won,
                        `Sentinel-7 Breach score: ${score}/100.`
                      )
                    }
                    onCancel={() => setActiveTrialId(null)}
                  />
                )}
                {activeTrialId === "agentic-workflows" && (
                  <AgentRouterChallenge
                    onComplete={(won, sum) =>
                      handleTrialDone("agentic-workflows", won, sum)
                    }
                  />
                )}
                {activeTrialId === "rag-alignment" && (
                  <FinalShowdownChallenge
                    authToken={authToken}
                    onComplete={(won, sum) =>
                      handleTrialDone("rag-alignment", won, sum)
                    }
                  />
                )}
              </div>
            )}
          </div>
        )}

        {tab === "council" && (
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
