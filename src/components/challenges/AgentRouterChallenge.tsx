import { useState } from "react";
import { Bot, CheckCircle2, ShieldAlert } from "lucide-react";
import { playErrorCue, playSuccessChime } from "../../utils/sound";

interface AgentRouterChallengeProps {
  onComplete: (wonImmunity: boolean, summary: string) => void;
}

interface AgentIncident {
  id: string;
  title: string;
  buggyLog: string;
  options: Array<{
    label: string;
    isSafe: boolean;
    outcome: string;
  }>;
}

const INCIDENTS: AgentIncident[] = [
  {
    id: "infinite-retry",
    title: "Incident 1: Weather Tool Retry Storm",
    buggyLog:
      "Tool `get_tide_forecast` returned 503 Timeout. Agent has retried 47 times in 12 seconds, burning all camp Compute!",
    options: [
      {
        label: "Remove all error handling and ask the LLM to guess the tide.",
        isSafe: false,
        outcome: "Agent hallucinated a calm tide during a reef surge.",
      },
      {
        label: "Add `max_retries = 2` with exponential backoff + cached fallback.",
        isSafe: true,
        outcome:
          "Bounded retries halted the loop cleanly and fell back to the last verified buoy log!",
      },
      {
        label: "Set retry delay to 0ms so it fails faster forever.",
        isSafe: false,
        outcome: "Still spun endlessly and tripped rate limits.",
      },
    ],
  },
  {
    id: "schema-mismatch",
    title: "Incident 2: Unvalidated Tool Output",
    buggyLog:
      "Planner Agent handed string `'five coconuts'` to Calculator Tool expecting an integer, crashing the supply pipeline.",
    options: [
      {
        label: "Enforce strict JSON Schema validation + auto-repair retry before tool call.",
        isSafe: true,
        outcome:
          "Schema guard caught the type mismatch and coerced clean integer `5` before execution!",
      },
      {
        label: "Let the agent run `eval()` on raw text strings.",
        isSafe: false,
        outcome: "Dangerous code-injection hazard triggered safety shutdown!",
      },
      {
        label: "Skip the Planner and force the Verifier to guess totals.",
        isSafe: false,
        outcome: "Supply numbers drifted with zero grounding.",
      },
    ],
  },
  {
    id: "human-handoff",
    title: "Incident 3: Irreversible Action Guardrail",
    buggyLog:
      "Supply Agent wants to send an emergency flare and spend 100% of remaining Compute based on a rumor from Pip.",
    options: [
      {
        label: "Auto-approve every irreversible action so the agent feels fast.",
        isSafe: false,
        outcome: "Fired the rescue flare by mistake on a hallucinated rumor!",
      },
      {
        label: "Require a Verifier source check + Human-in-the-Loop confirmation gate.",
        isSafe: true,
        outcome:
          "Verifier flagged Pip's ungrounded claim and paused for Human confirmation!",
      },
      {
        label: "Increase model temperature to 1.3 to see more creative plans.",
        isSafe: false,
        outcome: "Higher randomness worsened the ungrounded decision.",
      },
    ],
  },
];

export function AgentRouterChallenge({
  onComplete,
}: AgentRouterChallengeProps) {
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<Array<{ ok: boolean; note: string }>>([]);

  const incident = INCIDENTS[step];
  const finished = picks.length >= INCIDENTS.length;
  const score = picks.filter((p) => p.ok).length;

  const chooseOption = (opt: AgentIncident["options"][number]) => {
    if (finished) return;
    if (opt.isSafe) {
      playSuccessChime();
    } else {
      playErrorCue();
    }
    setPicks((prev) => [...prev, { ok: opt.isSafe, note: opt.outcome }]);
    if (step + 1 < INCIDENTS.length) {
      setStep((s) => s + 1);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-400">
              Day 5 Immunity Challenge · Agentic Tool-Use & Loop Recovery
            </p>
            <h2 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
              {finished ? "Agent Pipeline Audited" : incident.title}
            </h2>
          </div>
          <span className="text-sm font-mono tabular-nums text-slate-300">
            Fixes: {picks.length}/{INCIDENTS.length}
          </span>
        </div>

        {!finished ? (
          <>
            <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                <Bot className="w-4 h-4" />
                <span>Live Agent Incident Log</span>
              </div>
              <p className="text-sm font-mono text-slate-200 leading-relaxed">
                {incident.buggyLog}
              </p>
            </div>

            <div className="space-y-2.5">
              {incident.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => chooseOption(opt)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-4 text-left text-sm text-[#F4F1EA] hover:border-amber-400/60 hover:bg-[#1B2730] transition-colors cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#0E1418] p-5 space-y-3">
            <p className="font-display text-lg font-bold text-[#F4F1EA]">
              Pipeline Reliability: {score}/{INCIDENTS.length} Incidents Fixed
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              {score >= 2
                ? "Your agent guardrails stopped infinite loops, validated tool schemas, and protected irreversible actions—Immunity Won!"
                : "Unbounded agent loops drained camp Compute. Vera claimed Day 5 Immunity."}
            </p>
            <button
              type="button"
              onClick={() =>
                onComplete(
                  score >= 2,
                  score >= 2
                    ? `Human Surfer hardened ${score}/3 agentic tool-use pipelines to win Day 5 Immunity.`
                    : `Rival model outperformed on Agentic Loop Recovery (${score}/3 fixed).`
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
          Orchestrator Trace
        </h3>
        {picks.length === 0 ? (
          <p className="text-sm text-slate-400 leading-relaxed">
            Multi-step agents break in production when retries are unbounded, tool schemas aren&apos;t checked, or irreversible actions lack human approval.
          </p>
        ) : (
          <div className="space-y-3">
            {picks.map((p, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                  p.ok
                    ? "border-teal-500/40 bg-[#142326]"
                    : "border-rose-500/40 bg-[#25181C]"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {p.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span className="text-[#F4F1EA]">Incident {idx + 1}</span>
                </div>
                <p className="text-slate-200 leading-relaxed">{p.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
