import { GamePhase, PlayerProfile } from "../types/game";
import { PWAInstallButton } from "./PWAInstallButton";

interface TopBarProps {
  phase: GamePhase;
  player: PlayerProfile | null;
  onNavigateStage: (stage: "CAMP" | "CHALLENGE" | "COUNCIL") => void;
  onOpenDispatch: () => void;
  onOpenVideos: () => void;
  onOpenGuide: () => void;
  onOpenMembers: () => void;
  onOpenAccount: () => void;
  onReturnTitle: () => void;
  canAccessChallenge: boolean;
  canAccessCouncil: boolean;
}

export function TopBar({
  phase,
  player,
  onNavigateStage,
  onOpenDispatch,
  onOpenVideos,
  onOpenGuide,
  onOpenMembers,
  onOpenAccount,
  onReturnTitle,
  canAccessChallenge,
  canAccessCouncil,
}: TopBarProps) {
  const isPlaying = phase !== "TITLE";

  return (
    <header className="border-b border-white/10 bg-[#0E1418]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4">
        <button
          type="button"
          onClick={onReturnTitle}
          className="font-display text-lg font-bold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors cursor-pointer"
        >
          Surviving AI Surfer
        </button>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            disabled={!isPlaying}
            onClick={() => onNavigateStage("CAMP")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              phase === "CAMP"
                ? "text-amber-400 underline underline-offset-8 decoration-2"
                : "hover:text-white"
            }`}
          >
            Camp
          </button>
          <button
            type="button"
            disabled={!isPlaying || !canAccessChallenge}
            onClick={() => onNavigateStage("CHALLENGE")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              phase === "CHALLENGE"
                ? "text-amber-400 underline underline-offset-8 decoration-2"
                : "hover:text-white"
            }`}
          >
            Challenge
          </button>
          <button
            type="button"
            disabled={!isPlaying || !canAccessCouncil}
            onClick={() => onNavigateStage("COUNCIL")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              phase === "COUNCIL" || phase === "FINALE"
                ? "text-amber-400 underline underline-offset-8 decoration-2"
                : "hover:text-white"
            }`}
          >
            Council
          </button>
          <button
            type="button"
            onClick={onOpenDispatch}
            className="whitespace-nowrap shrink-0 text-teal-300 hover:text-teal-200 transition-colors cursor-pointer"
          >
            Daily Dispatch{player && !player.dispatchSolvedToday ? " · New" : ""}
          </button>
          <button
            type="button"
            onClick={onOpenVideos}
            className="whitespace-nowrap shrink-0 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
          >
            Videos
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="whitespace-nowrap shrink-0 hover:text-white transition-colors cursor-pointer"
          >
            Field Guide
          </button>
          <button
            type="button"
            onClick={onOpenMembers}
            className="whitespace-nowrap shrink-0 hover:text-white transition-colors cursor-pointer"
          >
            Members Area
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenAccount}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            {player
              ? `${player.displayName} · ${player.totalPoints} pts`
              : "Sign In"}
          </button>
        </div>
      </div>
    </header>
  );
}
