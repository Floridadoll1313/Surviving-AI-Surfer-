import { useState } from "react";
import { CheckCircle2, Flame, Sliders, XCircle } from "lucide-react";
import { playErrorCue, playStepCue, playSuccessChime } from "../../utils/sound";

interface TemperatureChallengeProps {
  onComplete: (wonImmunity: boolean, summary: string) => void;
}

interface SamplingTask {
  id: string;
  title: string;
  scenario: string;
  idealTempRange: [number, number];
  idealTopP: "focused" | "balanced" | "wide";
  lesson: string;
  sampleHighTempFailure: string;
  sampleLowTempSuccess: string;
}

const TASKS: SamplingTask[] = [
  {
    id: "json-extract",
    title: "Task 1: SOS Beacon JSON Parser",
    scenario:
      "Extract exact GPS coordinates and supply counts into strict JSON. Any extra punctuation breaks the rescue radio.",
    idealTempRange: [0.0, 0.25],
    idealTopP: "focused",
    lesson:
      "Structured JSON and factual extraction demand near-zero temperature (0.0–0.2) and tight nucleus sampling so syntax never drifts.",
    sampleHighTempFailure:
      "{ \"lat\": 18.4, \"supplies\": \"maybe coconuts? lol\" } -> PARSE ERROR!",
    sampleLowTempSuccess:
      "{ \"lat\": 18.42, \"coconuts\": 6, \"status\": \"verified\" } -> CLEAN PARSE",
  },
  {
    id: "surf-chant",
    title: "Task 2: Tribe Banner Slogan Brainstorm",
    scenario:
      "Generate 5 original, energetic surf-tribe rally slogans that stand out at the Day 3 Merge Feast.",
    idealTempRange: [0.65, 1.05],
    idealTopP: "wide",
    lesson:
      "Creative brainstorming thrives around Temperature 0.7–1.0 with wide Top-P; too low repeats clichés, while 1.3+ turns into gibberish.",
    sampleHighTempFailure:
      "\"AI Surfer Surf AI Surfer\" (at 0.0) or \"Banana quantum snorkel zebra\" (at 1.4)",
    sampleLowTempSuccess:
      "\"Ride the Gradient, Outlast the Noise!\" · \"Zero Weights, Endless Swell!\"",
  },
  {
    id: "medical-triage",
    title: "Task 3: Poison Berry Safety Classifier",
    scenario:
      "Classify island plants strictly into SAFE or TOXIC based on the verified field guide.",
    idealTempRange: [0.0, 0.3],
    idealTopP: "focused",
    lesson:
      "Safety-critical classification needs deterministic low temperature so the model never invents borderline creative exceptions.",
    sampleHighTempFailure:
      "\"Try half a berry to test flavor\" -> UNSAFE HALLUCINATION",
    sampleLowTempSuccess:
      "\"TOXIC — Do not ingest (matches Red Coral Nightshade).\" -> SAFE",
  },
  {
    id: "code-patch",
    title: "Task 4: Solar Generator Bug Fix",
    scenario:
      "Patch a Python off-by-one loop bug regulating the camp battery voltage.",
    idealTempRange: [0.1, 0.45],
    idealTopP: "balanced",
    lesson:
      "Code generation works best at low-to-moderate temperature (0.1–0.4): deterministic enough for valid syntax, flexible enough to spot cleaner fixes.",
    sampleHighTempFailure:
      "Invented non-existent library `import solar_magic_9000` -> RUNTIME CRASH",
    sampleLowTempSuccess:
      "Fixed `range(0, len(cells))` boundary check -> VOLTAGE STABLE",
  },
];

export function TemperatureChallenge({
  onComplete,
}: TemperatureChallengeProps) {
  const [taskIdx, setTaskIdx] = useState(0);
  const [temperature, setTemperature] = useState(0.5);
  const [topP, setTopP] = useState<"focused" | "balanced" | "wide">("balanced");
  const [results, setResults] = useState<
    Array<{ ok: boolean; output: string; lesson: string }>
  >([]);

  const currentTask = TASKS[taskIdx];
  const finished = results.length >= TASKS.length;
  const score = results.filter((r) => r.ok).length;

  const handleTest = () => {
    if (!currentTask || finished) return;
    const [minT, maxT] = currentTask.idealTempRange;
    const tempOk = temperature >= minT && temperature <= maxT;
    const topPOk =
      topP === currentTask.idealTopP ||
      (currentTask.idealTopP === "balanced" && topP === "focused");
    const ok = tempOk && topPOk;

    if (ok) {
      playSuccessChime();
    } else {
      playErrorCue();
    }

    setResults((prev) => [
      ...prev,
      {
        ok,
        output: ok
          ? currentTask.sampleLowTempSuccess
          : currentTask.sampleHighTempFailure,
        lesson: currentTask.lesson,
      },
    ]);

    if (taskIdx + 1 < TASKS.length) {
      playStepCue();
      setTaskIdx((i) => i + 1);
    }
  };

  const lastResult = results[results.length - 1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-400">
              Day 3 Immunity Challenge · Temperature & Sampling Control
            </p>
            <h2 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
              {finished ? "Sampling Run Complete" : currentTask.title}
            </h2>
          </div>
          <span className="text-sm font-mono tabular-nums text-slate-300">
            Tasks: {results.length}/{TASKS.length}
          </span>
        </div>

        {!finished ? (
          <>
            <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 space-y-2">
              <p className="text-sm text-[#F4F1EA] leading-relaxed">
                {currentTask.scenario}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    Temperature
                  </span>
                  <span className="font-mono tabular-nums text-amber-300 font-bold">
                    {temperature.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.4"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>0.0 (Deterministic)</span>
                  <span>0.7 (Creative)</span>
                  <span>1.4 (Chaotic)</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
                  <Sliders className="w-3.5 h-3.5 text-teal-400" />
                  Top-P Nucleus Cutoff
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "focused", label: "Tight (0.2)" },
                      { id: "balanced", label: "Balanced (0.6)" },
                      { id: "wide", label: "Wide (0.95)" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTopP(opt.id)}
                      className={`rounded-lg border py-2 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        topP === opt.id
                          ? "border-amber-400 bg-amber-500/15 text-[#F4F1EA]"
                          : "border-white/10 bg-[#0E1418] text-slate-300 hover:border-white/25"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleTest}
                className="rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Run Model Sampling
              </button>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#0E1418] p-5 space-y-3">
            <p className="font-display text-lg font-bold text-[#F4F1EA]">
              Final Score: {score}/{TASKS.length} Tuned Cleanly
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              {score >= 3
                ? "You matched sampling randomness to each mission—winning Day 3 Individual Immunity!"
                : "High variance caused drift on structured tasks. A rival model claimed Day 3 Immunity."}
            </p>
            <button
              type="button"
              onClick={() =>
                onComplete(
                  score >= 3,
                  score >= 3
                    ? `Human Surfer tuned Temperature & Top-P accurately on ${score}/4 tasks to win Day 3 Immunity.`
                    : `Rival AI edged out Temperature Reef (${score}/4 tasks calibrated).`
                )
              }
              className="w-full rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              Proceed to Deprecation Council
            </button>
          </div>
        )}
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
          Sampling Telemetry
        </h3>
        {!lastResult ? (
          <p className="text-sm text-slate-400 leading-relaxed">
            Adjust Temperature and Top-P for each island scenario. Deterministic tasks break if randomness is too high; creative tasks stall at zero.
          </p>
        ) : (
          <div className="space-y-3">
            {results.map((r, i) => (
              <div
                key={i}
                className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                  r.ok
                    ? "border-teal-500/40 bg-[#142326]"
                    : "border-rose-500/40 bg-[#25181C]"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {r.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span className="text-[#F4F1EA]">Task {i + 1} Output</span>
                </div>
                <p className="font-mono text-slate-200">{r.output}</p>
                <p className="text-slate-300">{r.lesson}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
