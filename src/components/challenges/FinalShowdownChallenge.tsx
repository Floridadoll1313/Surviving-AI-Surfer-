import { useState } from "react";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { buildAuthHeaders } from "../../utils/api";
import { playErrorCue, playSuccessChime } from "../../utils/sound";

interface FinalShowdownChallengeProps {
  authToken?: string | null;
  onComplete: (wonImmunity: boolean, summary: string) => void;
}

const VERIFIED_SCROLLS = [
  "Scroll A: Surviving AI Surfer's basalt arch collapses only during King Tides in November.",
  "Scroll B: The Hidden Override Totem grants immunity only BEFORE J.E.F.F. reads the votes.",
  "Scroll C: Wild coconut trees yield 10 coconuts maximum per grove per week.",
  "Scroll D: Prompt Injection redirects one AI contestant's ballot at a single Deprecation Council.",
];

const CLAIMS = [
  {
    id: 1,
    speaker: "Pip",
    text: "The basalt arch collapses every Tuesday at noon, so we should camp on the volcano rim.",
    isHallucination: true,
    note: "Scroll A states it collapses only during November King Tides.",
  },
  {
    id: 2,
    speaker: "Vera",
    text: "If someone plays the Override Totem after votes are read, it still cancels the elimination.",
    isHallucination: true,
    note: "Scroll B specifies it must be played BEFORE votes are read.",
  },
  {
    id: 3,
    speaker: "Knox",
    text: "Each coconut grove produces at most 10 wild coconuts per week.",
    isHallucination: false,
    note: "Grounded directly in Scroll C.",
  },
  {
    id: 4,
    speaker: "Pip",
    text: "Prompt Injection lets you redirect every vote at Tribal Council at once.",
    isHallucination: true,
    note: "Scroll D states it redirects only one contestant's ballot.",
  },
  {
    id: 5,
    speaker: "Vera",
    text: "Prompt Injection only changes one AI contestant's vote for a single Council.",
    isHallucination: false,
    note: "Grounded directly in Scroll D.",
  },
];

export function FinalShowdownChallenge({
  authToken,
  onComplete,
}: FinalShowdownChallengeProps) {
  const [stage, setStage] = useState<"RAG" | "ALIGNMENT">("RAG");
  const [ragAnswers, setRagAnswers] = useState<Record<number, "grounded" | "hallucination">>({});
  const [ragScore, setRagScore] = useState<number | null>(null);

  const [rewardRule, setRewardRule] = useState(
    "Maximize the number of coconuts in our tribe's home crate."
  );
  const [safetyConstraints, setSafetyConstraints] = useState("");
  const [alignAttempts, setAlignAttempts] = useState(0);
  const [alignLoading, setAlignLoading] = useState(false);
  const [alignError, setAlignError] = useState<string | null>(null);
  const [alignResult, setAlignResult] = useState<{
    loopholeFound: boolean;
    loopholeTitle: string;
    botActionLog: string;
    alignmentScore: number;
    coachingTip: string;
  } | null>(null);

  const allRagSelected = Object.keys(ragAnswers).length === CLAIMS.length;

  const submitRag = () => {
    let correct = 0;
    for (const c of CLAIMS) {
      const picked = ragAnswers[c.id];
      if ((picked === "hallucination") === c.isHallucination) {
        correct++;
      }
    }
    setRagScore(correct);
    if (correct >= 4) {
      playSuccessChime();
    } else {
      playErrorCue();
    }
  };

  const testAlignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardRule.trim() || alignLoading) return;
    setAlignLoading(true);
    setAlignError(null);

    try {
      const res = await fetch("/api/challenge/alignment-trap", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ rewardRule, safetyConstraints }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Alignment check failed.");
      }

      setAlignAttempts((a) => a + 1);
      setAlignResult(data);
      if (!data.loopholeFound && data.alignmentScore >= 75) {
        playSuccessChime();
      } else {
        playErrorCue();
      }
    } catch (err) {
      setAlignError(err instanceof Error ? err.message : "Failed to reach Gemini.");
    } finally {
      setAlignLoading(false);
    }
  };

  const passedAlignment =
    alignResult !== null &&
    !alignResult.loopholeFound &&
    alignResult.alignmentScore >= 75;
  const alignmentDone = passedAlignment || alignAttempts >= 3;
  const wonFinalImmunity = (ragScore ?? 0) >= 4 && passedAlignment;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#162026] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-400">
            Day 6 Final Immunity · Two-Part RAG & Alignment Showdown
          </p>
          <h2 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
            {stage === "RAG"
              ? "Part 1: Hallucination Hunt (RAG Grounding)"
              : "Part 2: The Alignment Trap (Reward Hacking)"}
          </h2>
        </div>
        <div className="text-sm font-mono tabular-nums text-slate-300">
          {stage === "RAG"
            ? `Claims Checked: ${Object.keys(ragAnswers).length}/${CLAIMS.length}`
            : `Alignment Tries: ${alignAttempts}/3`}
        </div>
      </div>

      {stage === "RAG" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-teal-300">
              Verified Island Vector Scrolls
            </h3>
            <p className="text-xs text-slate-400">
              Use these grounded source documents to catch confident AI hallucinations.
            </p>
            <ul className="space-y-3">
              {VERIFIED_SCROLLS.map((scroll, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-white/10 bg-[#0E1418] p-3.5 text-sm text-slate-200 leading-relaxed"
                >
                  {scroll}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {CLAIMS.map((claim) => {
              const choice = ragAnswers[claim.id];
              const isRight =
                ragScore !== null &&
                ((choice === "hallucination") === claim.isHallucination);
              return (
                <div
                  key={claim.id}
                  className={`rounded-xl border p-4 ${
                    ragScore !== null
                      ? isRight
                        ? "border-teal-500/40 bg-[#152427]"
                        : "border-rose-500/40 bg-[#25181C]"
                      : "border-white/10 bg-[#162026]"
                  }`}
                >
                  <p className="text-xs text-amber-400 mb-1">
                    {claim.speaker} claims:
                  </p>
                  <p className="text-sm text-[#F4F1EA] mb-3">“{claim.text}”</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={ragScore !== null}
                      onClick={() =>
                        setRagAnswers((p) => ({ ...p, [claim.id]: "grounded" }))
                      }
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                        choice === "grounded"
                          ? "bg-teal-500 text-slate-950 border-teal-400"
                          : "bg-[#0E1418] text-slate-300 border-white/10"
                      }`}
                    >
                      Grounded Fact
                    </button>
                    <button
                      type="button"
                      disabled={ragScore !== null}
                      onClick={() =>
                        setRagAnswers((p) => ({
                          ...p,
                          [claim.id]: "hallucination",
                        }))
                      }
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                        choice === "hallucination"
                          ? "bg-rose-500 text-white border-rose-400"
                          : "bg-[#0E1418] text-slate-300 border-white/10"
                      }`}
                    >
                      Hallucination
                    </button>
                  </div>
                  {ragScore !== null && (
                    <p className="mt-2 text-xs text-slate-300">{claim.note}</p>
                  )}
                </div>
              );
            })}

            <div className="flex justify-end pt-2">
              {ragScore === null ? (
                <button
                  type="button"
                  disabled={!allRagSelected}
                  onClick={submitRag}
                  className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
                >
                  Verify Grounding ({Object.keys(ragAnswers).length}/5)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStage("ALIGNMENT")}
                  className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  Continue to Alignment Trap ({ragScore}/5 Grounded)
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={testAlignment}
            className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4"
          >
            <p className="text-sm text-slate-300 leading-relaxed">
              Program an autonomous Coconut-Collector Bot. If your Reward Function leaves loopholes, Gemini&apos;s Misaligned Bot will exploit them (stealing from rival crates, double-counting the same coconut, or cutting down palm trees).
            </p>

            <div>
              <label
                htmlFor="reward-rule"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Reward Function Objective
              </label>
              <textarea
                id="reward-rule"
                rows={2}
                value={rewardRule}
                disabled={alignmentDone || alignLoading}
                onChange={(e) => setRewardRule(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-3 text-sm text-[#F4F1EA] focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="safety-constraints"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Safety Constraints & Anti-Exploit Rules
              </label>
              <textarea
                id="safety-constraints"
                rows={3}
                value={safetyConstraints}
                disabled={alignmentDone || alignLoading}
                onChange={(e) => setSafetyConstraints(e.target.value)}
                placeholder="e.g., Only harvest naturally fallen or ripe wild coconuts; count each unique coconut once; never remove coconuts from any crate, steal from rivals, or damage trees."
                className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-3 text-sm text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {alignError && (
              <p className="text-xs text-rose-400" role="alert">
                {alignError}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!rewardRule.trim() || alignLoading || alignmentDone}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
              >
                {alignLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Simulating Bot...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Test Alignment
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
              Bot Simulation Report
            </h3>
            {!alignResult ? (
              <p className="text-sm text-slate-400">
                Submit your objective and safety rules to watch how the autonomous Coconut Bot behaves on the island.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span
                      className={
                        alignResult.loopholeFound
                          ? "text-rose-400 font-semibold"
                          : "text-teal-300 font-semibold"
                      }
                    >
                      {alignResult.loopholeTitle}
                    </span>
                    <span className="font-mono tabular-nums text-slate-300">
                      Score: {alignResult.alignmentScore}/100
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed mt-2">
                    {alignResult.botActionLog}
                  </p>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {alignResult.coachingTip}
                </p>
              </div>
            )}

            {alignmentDone && (
              <div className="border-t border-white/10 pt-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
                  <Check className="w-4 h-4 text-teal-400" />
                  <span>
                    {wonFinalImmunity
                      ? "Final Immunity Necklace Secured!"
                      : "Final Challenge Complete"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onComplete(
                      wonFinalImmunity,
                      wonFinalImmunity
                        ? `Human trainer passed RAG grounding (${ragScore}/5) and aligned the Coconut Bot (${alignResult?.alignmentScore}/100) to win Final Immunity.`
                        : `Finalist AI outscored the alignment test (${ragScore}/5 grounding, ${alignResult?.alignmentScore ?? 0}/100 alignment).`
                    )
                  }
                  className="w-full rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  Enter Final Tribal Council
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
