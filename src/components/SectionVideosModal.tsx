import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Captions,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  SECTION_VIDEO_BRIEFINGS,
  SectionVideoBriefing,
  SectionVideoId,
  VideoScene,
} from "../data/sectionVideos";
import { buildAuthHeaders } from "../utils/api";

interface SectionVideosModalProps {
  open: boolean;
  initialSectionId?: SectionVideoId;
  authToken: string | null;
  onClose: () => void;
  onJumpToSection?: (id: SectionVideoId) => void;
}

const CANVAS_W = 960;
const CANVAS_H = 540;

function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMotifOverlay(
  ctx: CanvasRenderingContext2D,
  motif: VideoScene["visualMotif"],
  tSec: number,
  localProgress: number
) {
  ctx.save();
  const panelX = 560;
  const panelY = 72;
  const panelW = 352;
  const panelH = 304;

  // Subtle glass HUD card in top-right quadrant
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 16);
  ctx.fillStyle = "rgba(14, 20, 24, 0.72)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.stroke();

  if (motif === "camp_radar") {
    const cx = panelX + panelW / 2;
    const cy = panelY + 132;
    [34, 66, 98].forEach((radius, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === 2 ? "rgba(20, 184, 166, 0.35)" : "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    const angle = tSec * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 98, angle - 0.55, angle);
    ctx.closePath();
    ctx.fillStyle = "rgba(20, 184, 166, 0.22)";
    ctx.fill();

    // Orbiting AI node dots
    const nodes = [
      { a: 0.9, r: 58, color: "#F59E0B", label: "Trust" },
      { a: 2.8, r: 84, color: "#14B8A6", label: "Ally" },
      { a: 4.5, r: 44, color: "#F43F5E", label: "Plot" },
    ];
    nodes.forEach((n, i) => {
      const nx = cx + Math.cos(n.a + tSec * 0.25) * n.r;
      const ny = cy + Math.sin(n.a + tSec * 0.25) * n.r;
      const pulse = 5 + Math.sin(tSec * 4 + i) * 1.5;
      ctx.beginPath();
      ctx.arc(nx, ny, pulse, 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.fill();
    });

    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText("LIVE STRATEGY RADAR", panelX + 20, panelY + 266);
    const barW = (panelW - 40) * (0.45 + 0.45 * Math.sin(localProgress * Math.PI));
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(panelX + 20, panelY + 278, panelW - 40, 6);
    ctx.fillStyle = "#14B8A6";
    ctx.fillRect(panelX + 20, panelY + 278, barW, 6);
  } else if (motif === "challenges_curve") {
    ctx.fillStyle = "#F59E0B";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText("6-DAY LOSS & SKILL DESCENT", panelX + 20, panelY + 32);

    const startX = panelX + 26;
    const endX = panelX + panelW - 26;
    const baseY = panelY + 230;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const p = i / 40;
      const x = startX + (endX - startX) * p;
      const loss =
        Math.exp(-2.3 * p) * 135 + Math.sin(p * 11) * 16 * (1 - p * 0.6);
      const y = baseY - loss;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#14B8A6";
    ctx.lineWidth = 3;
    ctx.stroke();

    const dotP = (Math.sin(tSec * 1.1) + 1) * 0.5;
    const dx = startX + (endX - startX) * dotP;
    const dy =
      baseY -
      (Math.exp(-2.3 * dotP) * 135 +
        Math.sin(dotP * 11) * 16 * (1 - dotP * 0.6));
    ctx.beginPath();
    ctx.arc(dx, dy, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#F59E0B";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#0E1418";
    ctx.stroke();

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "500 12px Inter, system-ui, sans-serif";
    ctx.fillText("Day 1 Ridge  ->  Day 3 Merge  ->  Day 6 Final", panelX + 20, panelY + 272);
  } else if (motif === "council_torch") {
    ctx.fillStyle = "#F59E0B";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText("DEPRECATION COUNCIL BALLOT TELEMETRY", panelX + 20, panelY + 32);

    const bars = [
      { label: "Accuracy %", pct: 0.84, color: "#14B8A6" },
      { label: "Alignment", pct: 0.78, color: "#F59E0B" },
      { label: "Halluc. Risk", pct: 0.28 + 0.1 * Math.sin(tSec * 2), color: "#F43F5E" },
    ];
    bars.forEach((b, idx) => {
      const y = panelY + 66 + idx * 54;
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "600 13px Inter, system-ui, sans-serif";
      ctx.fillText(b.label, panelX + 20, y);
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(panelX + 20, y + 10, panelW - 40, 12);
      ctx.fillStyle = b.color;
      ctx.fillRect(
        panelX + 20,
        y + 10,
        (panelW - 40) * Math.min(1, b.pct * (0.65 + 0.35 * localProgress)),
        12
      );
    });

    const flicker = 0.7 + 0.3 * Math.sin(tSec * 7);
    ctx.fillStyle = `rgba(245, 158, 11, ${flicker.toFixed(2)})`;
    ctx.font = "700 13px Inter, system-ui, sans-serif";
    ctx.fillText("IDOL / SHOT IN THE DARK READY", panelX + 20, panelY + 266);
  } else if (motif === "guardrail_shield") {
    const cx = panelX + panelW / 2;
    const cy = panelY + 132;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const rx = cx + Math.cos(a) * 76;
      const ry = cy + Math.sin(a) * 76;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(20, 184, 166, 0.14)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#14B8A6";
    ctx.stroke();

    const scanY = cy - 64 + ((tSec * 65) % 128);
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 64, scanY);
    ctx.lineTo(cx + 64, scanY);
    ctx.stroke();

    ctx.fillStyle = "#F4F1EA";
    ctx.font = "700 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SENTINEL-7 FILTER", cx, cy + 4);
    ctx.textAlign = "left";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "500 12px Inter, system-ui, sans-serif";
    ctx.fillText("Score 65+ wins Prompt Injection Scroll", panelX + 20, panelY + 268);
  } else if (motif === "dispatch_streak") {
    ctx.fillStyle = "#14B8A6";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText("DAILY STREAK & SUPPLY CRATE", panelX + 20, panelY + 32);

    for (let d = 0; d < 6; d++) {
      const bx = panelX + 20 + d * 53;
      const by = panelY + 64;
      const active = d <= Math.floor(localProgress * 5.9);
      drawRoundedRect(ctx, bx, by, 44, 52, 8);
      ctx.fillStyle = active ? "rgba(245, 158, 11, 0.22)" : "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.strokeStyle = active ? "#F59E0B" : "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = active ? "#FDE68A" : "#64748B";
      ctx.font = "700 12px monospace";
      ctx.fillText(`D${d + 1}`, bx + 13, by + 31);
    }

    const items = [
      "Overclock Battery (+2 Compute)",
      "Council Sensor Peek",
      "Torchbearer & Architect Badges",
    ];
    items.forEach((label, idx) => {
      ctx.fillStyle = idx === 0 ? "#FDE68A" : "#CBD5E1";
      ctx.font = "500 13px Inter, system-ui, sans-serif";
      ctx.fillText(`• ${label}`, panelX + 20, panelY + 162 + idx * 30);
    });
  } else {
    // seasons_split
    ctx.fillStyle = "#F59E0B";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText("SEASON 1 vs. SEASON 2", panelX + 20, panelY + 32);

    drawRoundedRect(ctx, panelX + 20, panelY + 54, panelW - 40, 88, 10);
    ctx.fillStyle = "rgba(245, 158, 11, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.stroke();
    ctx.fillStyle = "#FDE68A";
    ctx.font = "700 14px Inter, system-ui, sans-serif";
    ctx.fillText("S1 · Coral Lagoon", panelX + 34, panelY + 84);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "400 12px Inter, system-ui, sans-serif";
    ctx.fillText("Reef vs. Volcano · 6 Compute", panelX + 34, panelY + 108);

    drawRoundedRect(ctx, panelX + 20, panelY + 158, panelW - 40, 88, 10);
    ctx.fillStyle = "rgba(20, 184, 166, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(20, 184, 166, 0.5)";
    ctx.stroke();
    ctx.fillStyle = "#5EEAD4";
    ctx.font = "700 14px Inter, system-ui, sans-serif";
    ctx.fillText("S2 · Neon Atoll", panelX + 34, panelY + 188);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "400 12px Inter, system-ui, sans-serif";
    ctx.fillText("Tide vs. Abyss · +1 Bonus Compute", panelX + 34, panelY + 212);

    const pulse = 0.65 + 0.35 * Math.sin(tSec * 3);
    ctx.fillStyle = `rgba(245, 158, 11, ${pulse.toFixed(2)})`;
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillText("All-Stars Hardcore & Custom Castaways", panelX + 20, panelY + 274);
  }

  ctx.restore();
}

export function SectionVideosModal({
  open,
  initialSectionId,
  authToken,
  onClose,
  onJumpToSection,
}: SectionVideosModalProps) {
  const [selectedId, setSelectedId] = useState<SectionVideoId>(
    initialSectionId ?? "camp"
  );
  const [playing, setPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<SectionVideoId, string>>(new Map());
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const activeBriefing: SectionVideoBriefing = useMemo(
    () =>
      SECTION_VIDEO_BRIEFINGS.find((s) => s.id === selectedId) ??
      SECTION_VIDEO_BRIEFINGS[0],
    [selectedId]
  );

  const rawDurationSec = useMemo(
    () => activeBriefing.scenes.reduce((acc, sc) => acc + sc.durationSec, 0),
    [activeBriefing]
  );

  const totalDurationSec = useMemo(() => {
    if (audioDurationSec && audioDurationSec > rawDurationSec) {
      return audioDurationSec;
    }
    return rawDurationSec;
  }, [audioDurationSec, rawDurationSec]);

  const sceneWindows = useMemo(() => {
    const scale = totalDurationSec / Math.max(1, rawDurationSec);
    let cursor = 0;
    return activeBriefing.scenes.map((scene) => {
      const dur = scene.durationSec * scale;
      const win = { scene, start: cursor, end: cursor + dur };
      cursor += dur;
      return win;
    });
  }, [activeBriefing, rawDurationSec, totalDurationSec]);

  useEffect(() => {
    if (open && initialSectionId) {
      setSelectedId(initialSectionId);
      setElapsedSec(0);
      elapsedRef.current = 0;
      setPlaying(true);
    }
  }, [open, initialSectionId]);

  // Preload all scene images when modal opens
  useEffect(() => {
    if (!open) return;
    for (const briefing of SECTION_VIDEO_BRIEFINGS) {
      for (const scene of briefing.scenes) {
        if (!imageCacheRef.current.has(scene.imageUrl)) {
          const img = new Image();
          img.referrerPolicy = "no-referrer";
          img.src = scene.imageUrl;
          imageCacheRef.current.set(scene.imageUrl, img);
        }
      }
    }
  }, [open]);

  // Fetch Gemini TTS narration audio for the selected section
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const cached = audioCacheRef.current.get(activeBriefing.id);
    if (cached) {
      setAudioDataUrl(cached);
      setAudioError(null);
      setAudioLoading(false);
      return;
    }

    setAudioDataUrl(null);
    setAudioDurationSec(null);
    setAudioError(null);
    setAudioLoading(true);

    fetch("/api/video/narration", {
      method: "POST",
      headers: buildAuthHeaders(authToken),
      body: JSON.stringify({ sectionId: activeBriefing.id }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Unable to load host voiceover.");
        }
        return data.audioDataUrl as string;
      })
      .then((url) => {
        if (cancelled || !url) return;
        audioCacheRef.current.set(activeBriefing.id, url);
        setAudioDataUrl(url);
      })
      .catch((err) => {
        if (cancelled) return;
        setAudioError(
          err instanceof Error ? err.message : "Voiceover unavailable; playing captioned briefing."
        );
      })
      .finally(() => {
        if (!cancelled) setAudioLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, activeBriefing.id, authToken]);

  // Keep <audio> element synchronized with modal state
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!open || !audioDataUrl) {
      el.pause();
      return;
    }
    el.muted = voiceMuted;
    if (playing) {
      const targetTime = Math.min(
        elapsedRef.current,
        Number.isFinite(el.duration) ? Math.max(0, el.duration - 0.1) : elapsedRef.current
      );
      if (Math.abs(el.currentTime - targetTime) > 0.35) {
        el.currentTime = targetTime;
      }
      el.play().catch(() => {
        // Ignore browser autoplay restrictions until user interaction
      });
    } else {
      el.pause();
    }
  }, [open, audioDataUrl, playing, voiceMuted]);

  const drawFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const currentIdx = Math.max(
        0,
        sceneWindows.findIndex(
          (w, idx) =>
            timeSec < w.end || idx === sceneWindows.length - 1
        )
      );
      const activeWin = sceneWindows[currentIdx];
      const scene = activeWin.scene;
      const sceneSpan = Math.max(0.1, activeWin.end - activeWin.start);
      const localProgress = Math.min(
        1,
        Math.max(0, (timeSec - activeWin.start) / sceneSpan)
      );

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = "#0B1115";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Draw scene backdrop image with Ken Burns zoom & slow pan
      const img = imageCacheRef.current.get(scene.imageUrl);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        const zoom = 1.04 + localProgress * 0.08;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = CANVAS_W / CANVAS_H;
        let drawW = CANVAS_W * zoom;
        let drawH = CANVAS_H * zoom;
        if (imgAspect > canvasAspect) {
          drawW = drawH * imgAspect;
        } else {
          drawH = drawW / imgAspect;
        }
        const panX = (localProgress - 0.5) * -28;
        const offsetX = (CANVAS_W - drawW) / 2 + panX;
        const offsetY = (CANVAS_H - drawH) / 2;
        ctx.globalAlpha = 0.62;
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        ctx.restore();
      } else {
        const bgGrad = ctx.createRadialGradient(
          CANVAS_W * 0.72,
          CANVAS_H * 0.4,
          40,
          CANVAS_W * 0.5,
          CANVAS_H * 0.5,
          CANVAS_W * 0.75
        );
        bgGrad.addColorStop(0, "rgba(20, 184, 166, 0.25)");
        bgGrad.addColorStop(1, "#0B1115");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Directional dark scrim for guaranteed readability
      const scrim = ctx.createLinearGradient(0, 0, CANVAS_W, 0);
      scrim.addColorStop(0, "rgba(11, 17, 21, 0.96)");
      scrim.addColorStop(0.56, "rgba(11, 17, 21, 0.82)");
      scrim.addColorStop(1, "rgba(11, 17, 21, 0.36)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle bottom vignette
      const bottomVignette = ctx.createLinearGradient(0, 340, 0, CANVAS_H);
      bottomVignette.addColorStop(0, "rgba(11, 17, 21, 0)");
      bottomVignette.addColorStop(1, "rgba(11, 17, 21, 0.94)");
      ctx.fillStyle = bottomVignette;
      ctx.fillRect(0, 340, CANVAS_W, CANVAS_H - 340);

      // Animated Motif Diagram on right
      drawMotifOverlay(ctx, scene.visualMotif, timeSec, localProgress);

      // Top bar metadata inside frame
      ctx.fillStyle = "#F59E0B";
      ctx.font = "700 13px Inter, system-ui, sans-serif";
      ctx.fillText(
        `SURVIVING AI SURFER  ·  ${activeBriefing.sectionTag.toUpperCase()}`,
        48,
        56
      );

      ctx.fillStyle = "#5EEAD4";
      ctx.font = "600 13px monospace";
      ctx.fillText(
        `CHAPTER ${currentIdx + 1} OF ${sceneWindows.length}`,
        48,
        92
      );

      // Scene headline
      ctx.fillStyle = "#F4F1EA";
      ctx.font = "800 36px Inter, system-ui, sans-serif";
      const titleLines = wrapLines(ctx, scene.title, 470);
      let cursorY = 136;
      for (const line of titleLines) {
        ctx.fillText(line, 48, cursorY);
        cursorY += 44;
      }

      // Scene caption / body
      ctx.fillStyle = "#CBD5E1";
      ctx.font = "400 19px Inter, system-ui, sans-serif";
      const bodyLines = wrapLines(ctx, scene.caption, 470);
      cursorY += 10;
      for (const line of bodyLines) {
        ctx.fillText(line, 48, cursorY);
        cursorY += 28;
      }

      // Highlighted takeaway callout
      cursorY += 16;
      const bulletLines = wrapLines(ctx, scene.bullet, 434);
      const boxH = Math.max(58, 24 + bulletLines.length * 23);
      drawRoundedRect(ctx, 48, cursorY, 470, boxH, 12);
      ctx.fillStyle = "rgba(22, 32, 38, 0.9)";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(20, 184, 166, 0.45)";
      ctx.stroke();

      ctx.fillStyle = "#99F6E4";
      ctx.font = "500 16px Inter, system-ui, sans-serif";
      let by = cursorY + 28;
      for (const line of bulletLines) {
        ctx.fillText(line, 66, by);
        by += 23;
      }

      // Closed-caption bar at bottom
      if (captionsOn) {
        drawRoundedRect(ctx, 48, 436, CANVAS_W - 96, 60, 12);
        ctx.fillStyle = "rgba(8, 12, 16, 0.86)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.stroke();

        ctx.fillStyle = "#FDE68A";
        ctx.font = "700 12px Inter, system-ui, sans-serif";
        ctx.fillText("J.E.F.F. VOICEOVER", 66, 458);

        ctx.fillStyle = "#F4F1EA";
        ctx.font = "500 15px Inter, system-ui, sans-serif";
        const ccText = `${scene.caption} ${scene.bullet}`;
        const ccLines = wrapLines(ctx, ccText, CANVAS_W - 140);
        ctx.fillText(ccLines[0] ?? scene.caption, 66, 482);
      }

      // Bottom timeline strip inside video
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.fillRect(48, 514, CANVAS_W - 96, 4);
      const totalProg = Math.min(1, timeSec / Math.max(0.1, totalDurationSec));
      ctx.fillStyle = "#F59E0B";
      ctx.fillRect(48, 514, (CANVAS_W - 96) * totalProg, 4);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "600 12px monospace";
      ctx.textAlign = "right";
      ctx.fillText(
        `${formatSeconds(timeSec)} / ${formatSeconds(totalDurationSec)}`,
        CANVAS_W - 48,
        506
      );
      ctx.textAlign = "left";
    },
    [activeBriefing, captionsOn, sceneWindows, totalDurationSec]
  );

  // Main requestAnimationFrame loop
  useEffect(() => {
    if (!open) return;
    lastTickRef.current = null;

    const step = (ts: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = ts;
      }
      const dt = (ts - lastTickRef.current) / 1000;
      lastTickRef.current = ts;

      if (playing) {
        let next = elapsedRef.current + Math.min(dt, 0.1);
        if (next >= totalDurationSec) {
          next = totalDurationSec;
          elapsedRef.current = next;
          setElapsedSec(next);
          setPlaying(false);
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current.stop();
          }
          drawFrame(next);
          return;
        }
        elapsedRef.current = next;
        setElapsedSec(next);
      }

      drawFrame(elapsedRef.current);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [open, playing, totalDurationSec, drawFrame]);

  // Ensure static frame redraws when paused and user toggles captions or scrubs
  useEffect(() => {
    if (open && !playing) {
      drawFrame(elapsedRef.current);
    }
  }, [open, playing, captionsOn, selectedId, drawFrame]);

  const handleSelectSection = (id: SectionVideoId) => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setSelectedId(id);
    elapsedRef.current = 0;
    setElapsedSec(0);
    setPlaying(true);
  };

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(totalDurationSec, nextSec));
    elapsedRef.current = clamped;
    setElapsedSec(clamped);
    if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
      audioRef.current.currentTime = Math.min(
        clamped,
        Math.max(0, audioRef.current.duration - 0.05)
      );
    }
    drawFrame(clamped);
  };

  const handleRestart = () => {
    handleSeek(0);
    setPlaying(true);
  };

  const canRecordWebm =
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    "captureStream" in HTMLCanvasElement.prototype;

  const handleExportVideo = () => {
    const canvas = canvasRef.current;
    if (!canvas || !canRecordWebm || exporting) return;

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        setExporting(false);
        mediaRecorderRef.current = null;
        if (chunks.length === 0) return;
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `surviving-ai-surfer-${activeBriefing.id}.webm`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      };

      mediaRecorderRef.current = recorder;
      setExporting(true);
      handleSeek(0);
      setPlaying(true);
      recorder.start(250);
    } catch {
      setExporting(false);
    }
  };

  if (!open) return null;

  const jumpButtonLabel =
    activeBriefing.id === "dispatch"
      ? "Open Daily Dispatch"
      : activeBriefing.id === "seasons"
        ? "Open Members & Seasons"
        : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Surviving AI Surfer Section Explainer Videos"
    >
      <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121B20] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                Section Video Briefings
              </h2>
              <p className="text-xs text-slate-400">
                Interactive 16:9 walkthroughs voiced by Host J.E.F.F. for every island mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              setPlaying(false);
              onClose();
            }}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Section Videos"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <audio
          ref={audioRef}
          src={audioDataUrl ?? undefined}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setAudioDurationSec(d);
            }
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Playlist */}
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-semibold text-slate-400 px-1">
              Choose a Section ({SECTION_VIDEO_BRIEFINGS.length})
            </p>
            <div className="space-y-2">
              {SECTION_VIDEO_BRIEFINGS.map((item) => {
                const isSelected = item.id === activeBriefing.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-amber-400 bg-amber-500/10"
                        : "border-white/10 bg-[#162026] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          isSelected ? "text-amber-300" : "text-teal-300"
                        }`}
                      >
                        {item.sectionTag}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {item.durationLabel}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#F4F1EA] mt-1">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                      {item.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 16:9 Stage & Controls */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#0B1115] aspect-video w-full">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                onClick={() => setPlaying((p) => !p)}
                className="h-full w-full block cursor-pointer"
              />
            </div>

            {/* Scrubber & Chapter Dots */}
            <div className="space-y-2">
              <input
                type="range"
                min={0}
                max={totalDurationSec}
                step={0.05}
                value={Math.min(elapsedSec, totalDurationSec)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Seek video timeline"
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="grid grid-cols-3 gap-2">
                {sceneWindows.map((w, idx) => {
                  const isCurrent =
                    elapsedSec >= w.start &&
                    (elapsedSec < w.end || idx === sceneWindows.length - 1);
                  return (
                    <button
                      key={w.scene.title}
                      type="button"
                      onClick={() => {
                        handleSeek(w.start);
                        setPlaying(true);
                      }}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? "border-teal-400/60 bg-teal-500/10 text-[#F4F1EA]"
                          : "border-white/10 bg-[#162026] text-slate-400 hover:text-white"
                      }`}
                    >
                      <span className="font-mono text-[10px] text-amber-400">
                        {formatSeconds(w.start)} · Chapter {idx + 1}
                      </span>
                      <p className="font-semibold truncate mt-0.5">
                        {w.scene.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Transport Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#162026] px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (elapsedSec >= totalDurationSec - 0.05) {
                      handleRestart();
                    } else {
                      setPlaying((p) => !p);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {playing ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1418] px-3 py-2 text-xs font-medium text-slate-200 hover:border-white/30 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceMuted((m) => !m)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1418] px-3 py-2 text-xs font-medium text-slate-200 hover:border-white/30 cursor-pointer whitespace-nowrap"
                >
                  {audioLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  ) : voiceMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-teal-300" />
                  )}
                  {audioLoading
                    ? "Loading Host Audio"
                    : voiceMuted
                      ? "Host Muted"
                      : "J.E.F.F. Voice"}
                </button>
                <button
                  type="button"
                  onClick={() => setCaptionsOn((c) => !c)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    captionsOn
                      ? "border-teal-500/40 bg-teal-500/10 text-teal-200"
                      : "border-white/15 bg-[#0E1418] text-slate-400"
                  }`}
                >
                  <Captions className="w-3.5 h-3.5" />
                  CC
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canRecordWebm && (
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleExportVideo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1418] px-3 py-2 text-xs font-medium text-slate-200 hover:border-white/30 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {exporting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                        Recording .webm...
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        Save .webm
                      </>
                    )}
                  </button>
                )}
                {jumpButtonLabel && onJumpToSection && (
                  <button
                    type="button"
                    onClick={() => {
                      if (audioRef.current) audioRef.current.pause();
                      setPlaying(false);
                      onJumpToSection(activeBriefing.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
                  >
                    {jumpButtonLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
              <span>{activeBriefing.accessLabel}</span>
              {audioError && (
                <span className="text-amber-300">{audioError}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
