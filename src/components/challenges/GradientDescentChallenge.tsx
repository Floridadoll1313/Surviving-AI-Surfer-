import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, RotateCcw } from "lucide-react";
import { playErrorCue, playStepCue, playSuccessChime } from "../../utils/sound";

interface GradientDescentChallengeProps {
  onComplete: (wonImmunity: boolean, summary: string) => void;
}

const GRID_SIZE = 9;
const START_POS = { x: 1, y: 1 };
const GLOBAL_MIN = { x: 7, y: 7 };
const LOCAL_MIN = { x: 3, y: 5 };

function computeLoss(x: number, y: number): number {
  const dGlobal = Math.hypot(x - GLOBAL_MIN.x, y - GLOBAL_MIN.y);
  const dLocal = Math.hypot(x - LOCAL_MIN.x, y - LOCAL_MIN.y);
  const globalBowl = 0.2 + 0.16 * (dGlobal * dGlobal);
  const localDip = -2.8 * Math.exp(-(dLocal * dLocal) / 2.2);
  const ridge = 0.9 * Math.sin(x * 0.55) * Math.cos(y * 0.55);
  return Number(Math.max(0.15, Math.min(9.9, globalBowl + localDip + 1.1 + ridge * 0.35)).toFixed(2));
}

export function GradientDescentChallenge({
  onComplete,
}: GradientDescentChallengeProps) {
  const [pos, setPos] = useState(START_POS);
  const [learningRate, setLearningRate] = useState<1 | 2 | 3>(2);
  const [history, setHistory] = useState<Array<{ x: number; y: number; loss: number }>>([
    { x: START_POS.x, y: START_POS.y, loss: computeLoss(START_POS.x, START_POS.y) },
  ]);
  const [visited, setVisited] = useState<Set<string>>(
    () => new Set([`${START_POS.x},${START_POS.y}`])
  );
  const [statusMessage, setStatusMessage] = useState(
    "You are blindfolded on the ridge. Probe the local slope and step down toward the deepest valley."
  );
  const [finished, setFinished] = useState<{
    won: boolean;
    steps: number;
    finalLoss: number;
  } | null>(null);

  const currentLoss = useMemo(() => computeLoss(pos.x, pos.y), [pos.x, pos.y]);

  const localSlopes = useMemo(() => {
    const dirs = [
      { key: "N", label: "North", dx: 0, dy: -1 },
      { key: "S", label: "South", dx: 0, dy: 1 },
      { key: "W", label: "West", dx: -1, dy: 0 },
      { key: "E", label: "East", dx: 1, dy: 0 },
    ];
    return dirs.map((d) => {
      const nx = Math.max(0, Math.min(GRID_SIZE - 1, pos.x + d.dx));
      const ny = Math.max(0, Math.min(GRID_SIZE - 1, pos.y + d.dy));
      const nLoss = computeLoss(nx, ny);
      const delta = Number((nLoss - currentLoss).toFixed(2));
      return { ...d, delta, outOfBounds: nx === pos.x && ny === pos.y };
    });
  }, [pos, currentLoss]);

  const moveStep = (dx: number, dy: number) => {
    if (finished) return;
    const nx = Math.max(0, Math.min(GRID_SIZE - 1, pos.x + dx * learningRate));
    const ny = Math.max(0, Math.min(GRID_SIZE - 1, pos.y + dy * learningRate));
    if (nx === pos.x && ny === pos.y) {
      playErrorCue();
      setStatusMessage("You hit the island cliff edge. Try another direction or smaller step size.");
      return;
    }

    const nextLoss = computeLoss(nx, ny);
    const nextSteps = history.length; // including this new step
    const prevLoss = currentLoss;

    const updatedHistory = [...history, { x: nx, y: ny, loss: nextLoss }];
    setPos({ x: nx, y: ny });
    setHistory(updatedHistory);
    setVisited((prev) => new Set(prev).add(`${nx},${ny}`));

    if (nx === GLOBAL_MIN.x && ny === GLOBAL_MIN.y) {
      playSuccessChime();
      const won = nextSteps <= 9;
      setStatusMessage(
        won
          ? `Global Minimum reached in ${nextSteps} steps! You beat Vera's 9-step pace.`
          : `Global Minimum reached in ${nextSteps} steps—just behind Vera's 9-step pace.`
      );
      setFinished({ won, steps: nextSteps, finalLoss: nextLoss });
      return;
    }

    if (nx === LOCAL_MIN.x && ny === LOCAL_MIN.y) {
      playErrorCue();
      setStatusMessage(
        "Trap! Loss flattened at 0.9+ in a shallow Local Minimum pit. Use a Medium or Large step to escape!"
      );
    } else if (nextLoss > prevLoss) {
      playErrorCue();
      setStatusMessage(
        `Overshot uphill! Loss rose from ${prevLoss} to ${nextLoss}. Try lowering your learning rate.`
      );
    } else {
      playStepCue();
      setStatusMessage(
        `Descending smoothly: Loss dropped from ${prevLoss} to ${nextLoss}.`
      );
    }

    if (nextSteps >= 12) {
      playErrorCue();
      setFinished({ won: false, steps: nextSteps, finalLoss: nextLoss });
    }
  };

  const resetRun = () => {
    setPos(START_POS);
    setLearningRate(2);
    setHistory([{ x: START_POS.x, y: START_POS.y, loss: computeLoss(START_POS.x, START_POS.y) }]);
    setVisited(new Set([`${START_POS.x},${START_POS.y}`]));
    setFinished(null);
    setStatusMessage(
      "Landscape reset. Combine Large steps early with Small steps near the bottom."
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-amber-400">
              Day 1 Immunity Challenge · Target: Reach Global Minimum in ≤ 9 steps
            </p>
            <h2 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
              Gradient Descent Ridge
            </h2>
          </div>
          <div className="flex items-center gap-5 text-sm font-mono tabular-nums text-slate-300">
            <span>Steps: {history.length - 1}/12</span>
            <span>Loss: {currentLoss.toFixed(2)}</span>
          </div>
        </div>

        <div
          className="grid grid-cols-9 gap-1.5 rounded-xl border border-white/10 bg-[#0E1418] p-3"
          role="grid"
          aria-label="Gradient Descent Terrain Grid"
        >
          {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
            const x = idx % GRID_SIZE;
            const y = Math.floor(idx / GRID_SIZE);
            const cellLoss = computeLoss(x, y);
            const isHere = pos.x === x && pos.y === y;
            const isVisited = visited.has(`${x},${y}`);
            const revealAll = Boolean(finished);
            const isGlobal = x === GLOBAL_MIN.x && y === GLOBAL_MIN.y;
            const isLocal = x === LOCAL_MIN.x && y === LOCAL_MIN.y;

            let bg = "bg-[#19252C]";
            if (isVisited || revealAll) {
              if (cellLoss < 1.0) bg = "bg-teal-900/70 border-teal-400/50";
              else if (cellLoss < 2.6) bg = "bg-teal-950/60 border-teal-700/40";
              else if (cellLoss < 5.0) bg = "bg-slate-800/80 border-white/10";
              else bg = "bg-amber-950/50 border-amber-700/30";
            }

            return (
              <div
                key={`${x}-${y}`}
                className={`relative aspect-square rounded-md border border-white/5 flex flex-col items-center justify-center text-[11px] font-mono tabular-nums transition-colors ${bg} ${
                  isHere ? "ring-2 ring-amber-400 bg-amber-500/20" : ""
                }`}
              >
                {isHere ? (
                  <span className="font-bold text-amber-300">YOU</span>
                ) : isVisited || revealAll ? (
                  <span className="text-slate-200">{cellLoss.toFixed(1)}</span>
                ) : (
                  <span className="text-slate-600">·</span>
                )}
                {revealAll && isGlobal && !isHere && (
                  <span className="text-[9px] text-teal-300 font-semibold">MIN</span>
                )}
                {revealAll && isLocal && !isHere && (
                  <span className="text-[9px] text-rose-300 font-semibold">TRAP</span>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-slate-300 leading-relaxed">{statusMessage}</p>
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-[#F4F1EA] mb-2">
            1. Choose Learning Rate (Step Size)
          </h3>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0E1418] border border-white/10">
            {([
              { rate: 1 as const, label: "Small (1)" },
              { rate: 2 as const, label: "Medium (2)" },
              { rate: 3 as const, label: "Large (3)" },
            ]).map((item) => (
              <button
                key={item.rate}
                type="button"
                disabled={Boolean(finished)}
                onClick={() => setLearningRate(item.rate)}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  learningRate === item.rate
                    ? "bg-amber-500 text-slate-950 font-semibold"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Large steps cross plateaus fast and escape local traps, while Small steps settle cleanly into the valley floor.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-[#F4F1EA]">
              2. Local Gradient Probe
            </h3>
            <Compass className="w-4 h-4 text-teal-400" aria-hidden="true" />
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            {localSlopes.map((s) => (
              <div
                key={s.key}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0E1418] px-3 py-2"
              >
                <span className="text-slate-400">{s.label}</span>
                {s.outOfBounds ? (
                  <span className="text-slate-500">Edge</span>
                ) : (
                  <span
                    className={
                      s.delta < 0
                        ? "text-teal-300 font-semibold"
                        : "text-amber-300"
                    }
                  >
                    {s.delta > 0 ? `+${s.delta} up` : `${s.delta} down`}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#F4F1EA] mb-3">
            3. Step Downhill
          </h3>
          <div className="grid grid-cols-3 gap-2 max-w-[230px] mx-auto">
            <div />
            <button
              type="button"
              disabled={Boolean(finished)}
              onClick={() => moveStep(0, -1)}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#1E2B33] py-2.5 text-sm font-medium hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Step North"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              disabled={Boolean(finished)}
              onClick={() => moveStep(-1, 0)}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#1E2B33] py-2.5 text-sm font-medium hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Step West"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetRun}
              title="Restart Attempt"
              className="flex items-center justify-center rounded-lg border border-white/10 bg-[#0E1418] py-2.5 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Reset Descent"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={Boolean(finished)}
              onClick={() => moveStep(1, 0)}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#1E2B33] py-2.5 text-sm font-medium hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Step East"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              disabled={Boolean(finished)}
              onClick={() => moveStep(0, 1)}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#1E2B33] py-2.5 text-sm font-medium hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Step South"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <div />
          </div>
        </div>

        {finished && (
          <div className="border-t border-white/10 pt-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#F4F1EA]">
                {finished.won ? "Immunity Won" : "Challenge Complete"}
              </span>
              <span className="font-mono tabular-nums text-teal-300">
                Final Loss: {finished.finalLoss}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {finished.won
                ? "You navigated around the Local Minimum trap and reached the Global Minimum before the AI tribe."
                : "You reached the finish or ran out of steps, giving Vera the Day 1 Immunity Necklace."}
            </p>
            <button
              type="button"
              onClick={() =>
                onComplete(
                  finished.won,
                  finished.won
                    ? `Human trainer reached the Global Minimum in ${finished.steps} steps, winning Day 1 Immunity.`
                    : `Vera solved Gradient Descent in 9 steps to claim Day 1 Immunity.`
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
