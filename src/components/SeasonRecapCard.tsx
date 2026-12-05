import { Download } from "lucide-react";
import { Contestant, SeasonMode } from "../types/game";

interface SeasonRecapCardProps {
  seasonName: string;
  seasonMode: SeasonMode;
  dayReached: number;
  won: boolean;
  headline: string;
  wins: number;
  conceptsMastered: number;
  totalConcepts: number;
  pointsDisplay: string;
  contestants: Contestant[];
  chronicle: string[];
}

export function SeasonRecapCard({
  seasonName,
  seasonMode,
  dayReached,
  won,
  headline,
  wins,
  conceptsMastered,
  totalConcepts,
  pointsDisplay,
  contestants,
  chronicle,
}: SeasonRecapCardProps) {
  const aiRivals = contestants.filter((c) => c.id !== "player");

  const handleDownloadPoster = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background volcanic gradient
    const bg = ctx.createLinearGradient(0, 0, 1200, 675);
    bg.addColorStop(0, "#0E1418");
    bg.addColorStop(0.55, "#162026");
    bg.addColorStop(1, "#0B1115");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 675);

    // Subtle frame border
    ctx.strokeStyle = won ? "rgba(245, 158, 11, 0.55)" : "rgba(20, 184, 166, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 1152, 627);

    // Header kicker
    ctx.fillStyle = "#F59E0B";
    ctx.font = "700 18px Inter, system-ui, sans-serif";
    ctx.fillText(
      `SURVIVING AI SURFER  ·  ${seasonName.toUpperCase()}  ·  ${
        seasonMode === "all_stars" ? "ALL-STARS HARDCORE" : "STANDARD"
      }`,
      60,
      82
    );

    // Headline
    ctx.fillStyle = "#F4F1EA";
    ctx.font = "800 46px Inter, system-ui, sans-serif";
    ctx.fillText(
      won ? "SOLE INTELLIGENCE CROWNED" : `SURVIVED TO DAY ${dayReached}`,
      60,
      142
    );

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "400 22px Inter, system-ui, sans-serif";
    ctx.fillText(headline.slice(0, 82), 60, 184);

    // Stat columns
    const stats = [
      { label: "IMMUNITY WINS", val: String(wins), color: "#F59E0B" },
      {
        label: "CONCEPTS MASTERED",
        val: `${conceptsMastered}/${totalConcepts}`,
        color: "#14B8A6",
      },
      { label: "SURFER POINTS", val: pointsDisplay, color: "#F4F1EA" },
      { label: "DAY REACHED", val: `Day ${dayReached}/6`, color: "#38BDF8" },
    ];
    stats.forEach((st, idx) => {
      const bx = 60 + idx * 272;
      ctx.fillStyle = "#0E1418";
      ctx.fillRect(bx, 224, 252, 102);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, 224, 252, 102);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "600 13px Inter, system-ui, sans-serif";
      ctx.fillText(st.label, bx + 20, 256);

      ctx.fillStyle = st.color;
      ctx.font = "800 32px monospace";
      ctx.fillText(st.val, bx + 20, 302);
    });

    // Castaway elimination strip
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 15px Inter, system-ui, sans-serif";
    ctx.fillText("CASTAWAY FIELD", 60, 372);

    aiRivals.forEach((c, idx) => {
      const bx = 60 + idx * 220;
      ctx.fillStyle = "#0E1418";
      ctx.fillRect(bx, 390, 204, 86);
      ctx.strokeStyle = c.eliminated
        ? "rgba(255,255,255,0.1)"
        : "rgba(245,158,11,0.5)";
      ctx.strokeRect(bx, 390, 204, 86);

      ctx.fillStyle = "#F4F1EA";
      ctx.font = "700 18px Inter, system-ui, sans-serif";
      ctx.fillText(c.name, bx + 16, 422);

      ctx.fillStyle = c.eliminated ? "#94A3B8" : "#F59E0B";
      ctx.font = "500 13px Inter, system-ui, sans-serif";
      ctx.fillText(
        c.eliminated ? `Out Day ${c.eliminatedDay ?? "?"}` : "Finalist",
        bx + 16,
        452
      );
    });

    // Chronicle highlights
    ctx.fillStyle = "#14B8A6";
    ctx.font = "700 15px Inter, system-ui, sans-serif";
    ctx.fillText("SEASON CHRONICLE", 60, 520);

    const recent = chronicle.slice(-3);
    recent.forEach((line, idx) => {
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "400 15px Inter, system-ui, sans-serif";
      ctx.fillText(`• ${line.slice(0, 106)}`, 60, 550 + idx * 28);
    });

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `surviving-ai-surfer-recap-day-${dayReached}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0E1418] p-5 text-left space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-teal-300">
            Season Chronicle Poster · {seasonName}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Save a shareable PNG summary of your alliance run, Jury field, and AI milestones.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadPoster}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Download Recap Card (.png)
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {aiRivals.map((c) => (
          <div
            key={c.id}
            className="rounded-lg border border-white/10 bg-[#162026] px-3 py-2 text-xs"
          >
            <p className="font-semibold text-[#F4F1EA] truncate">{c.name}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {c.eliminated ? `Out Day ${c.eliminatedDay ?? "?"}` : "Finalist"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
