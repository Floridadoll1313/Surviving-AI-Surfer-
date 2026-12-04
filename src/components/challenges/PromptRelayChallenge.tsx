import { useState } from "react";
import { Loader2, Plus, Send } from "lucide-react";
import { buildAuthHeaders } from "../../utils/api";
import { playErrorCue, playSuccessChime } from "../../utils/sound";

interface PromptRelayChallengeProps {
  authToken?: string | null;
  onComplete: (wonImmunity: boolean, summary: string) => void;
}

const TARGET_CONCEPT = "Overfitting";
const FORBIDDEN_WORDS = [
  "overfit",
  "overfitting",
  "memorize",
  "memorized",
  "memorizing",
  "training",
  "data",
  "exam",
];

export function PromptRelayChallenge({
  authToken,
  onComplete,
}: PromptRelayChallengeProps) {
  const [mode, setMode] = useState<"zero-shot" | "few-shot">("zero-shot");
  const [userPrompt, setUserPrompt] = useState("");
  const [examples, setExamples] = useState([
    {
      input: "A student learns only the exact practice sheet answers, then fails when questions are reworded.",
      output: "Overfitting",
    },
    {
      input: "A model ignores tiny quirks and handles brand-new real-world cases accurately.",
      output: "Generalization",
    },
  ]);
  const [attempts, setAttempts] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    violatedConstraint?: boolean;
    knoxGuess: string;
    knoxReasoning: string;
    success: boolean;
    conceptFeedback: string;
  } | null>(null);

  const maxAttempts = 4;
  const done = Boolean(result?.success) || attempts >= maxAttempts;

  const updateExample = (idx: number, field: "input" | "output", value: string) => {
    setExamples((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, [field]: value } : ex))
    );
  };

  const addExample = () => {
    if (examples.length >= 3) return;
    setExamples((prev) => [...prev, { input: "", output: "" }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userPrompt.trim() || loading || done) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/challenge/prompt-relay", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          mode,
          userPrompt,
          examples: mode === "few-shot" ? examples : [],
          targetConcept: TARGET_CONCEPT,
          forbiddenWords: FORBIDDEN_WORDS,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Prompt Relay request failed.");
      }

      setAttempts((a) => a + 1);
      setResult(data);
      if (data.success) {
        playSuccessChime();
      } else {
        playErrorCue();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach Gemini.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-400">
              Day 4 Immunity Challenge · Live Gemini Prompt Relay
            </p>
            <h2 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
              Guide Knox Without Forbidden Tokens
            </h2>
          </div>
          <span className="text-sm font-mono tabular-nums text-slate-300">
            Attempts: {attempts}/{maxAttempts}
          </span>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">Secret Target Concept</span>
            <span className="font-mono font-semibold text-teal-300">
              {TARGET_CONCEPT}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Forbidden words:{" "}
            <span className="font-mono text-rose-300">
              {FORBIDDEN_WORDS.join(", ")}
            </span>
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            Prompting Strategy
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0E1418] border border-white/10">
            <button
              type="button"
              onClick={() => setMode("zero-shot")}
              className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === "zero-shot"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Zero-Shot (Prompt Only)
            </button>
            <button
              type="button"
              onClick={() => setMode("few-shot")}
              className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === "few-shot"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Few-Shot (With Examples)
            </button>
          </div>
        </div>

        {mode === "few-shot" && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#0E1418] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-300">
                Few-Shot Demonstration Pairs
              </span>
              {examples.length < 3 && (
                <button
                  type="button"
                  onClick={addExample}
                  className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Example
                </button>
              )}
            </div>
            {examples.map((ex, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={ex.input}
                  onChange={(e) => updateExample(i, "input", e.target.value)}
                  placeholder="Analogy or clue..."
                  className="sm:col-span-2 rounded-lg border border-white/10 bg-[#162026] px-3 py-2 text-xs text-[#F4F1EA] focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={ex.output}
                  onChange={(e) => updateExample(i, "output", e.target.value)}
                  placeholder="Label..."
                  className="rounded-lg border border-white/10 bg-[#162026] px-3 py-2 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-400"
                />
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <label
            htmlFor="prompt-relay-input"
            className="block text-xs font-semibold text-slate-300"
          >
            Your Clue Prompt for Knox
          </label>
          <textarea
            id="prompt-relay-input"
            rows={3}
            value={userPrompt}
            disabled={done || loading}
            onChange={(e) => setUserPrompt(e.target.value)}
            placeholder="Describe what happens when a model fits noise from past islands so tightly that any new twist breaks it..."
            className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-3.5 text-sm text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />

          {error && (
            <p className="text-xs text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!userPrompt.trim() || loading || done}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Evaluating...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send to Knox
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
          Knox&apos;s Output Console
        </h3>

        {!result ? (
          <p className="text-sm text-slate-400 leading-relaxed">
            Knox interprets prompts strictly and literally. Test a Zero-Shot clue first—or switch to Few-Shot examples to anchor his pattern matching.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4">
              <p className="text-xs text-slate-400 mb-1">Knox Guessed</p>
              <p
                className={`font-display text-xl font-bold ${
                  result.success ? "text-teal-300" : "text-rose-300"
                }`}
              >
                {result.knoxGuess}
              </p>
              <p className="mt-2 text-sm text-slate-300">{result.knoxReasoning}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4">
              <p className="text-xs font-semibold text-amber-400 mb-1">
                Prompt Engineering Insight
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {result.conceptFeedback}
              </p>
            </div>
          </div>
        )}

        {done && (
          <div className="border-t border-white/10 pt-5 space-y-3">
            <p className="text-sm font-semibold text-[#F4F1EA]">
              {result?.success
                ? "Immunity Won · Knox nailed Overfitting"
                : "Out of Attempts · Rival Alliance Won Immunity"}
            </p>
            <button
              type="button"
              onClick={() =>
                onComplete(
                  Boolean(result?.success),
                  result?.success
                    ? `Human trainer steered Knox to "${TARGET_CONCEPT}" in ${attempts} attempt(s) using ${mode} prompting.`
                    : `Rival contestants finished the Prompt Relay first after ${attempts} attempts.`
                )
              }
              className="w-full rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              Proceed to Deprecation Council
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
