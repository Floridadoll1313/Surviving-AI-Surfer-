import { useEffect, useMemo, useState } from "react";
import { Film, X } from "lucide-react";
import {
  SECTION_VIDEO_BRIEFINGS,
  SectionVideoBriefing,
  SectionVideoId,
} from "../data/sectionVideos";
import { stopVoicePlayback, unlockVoiceAudio } from "../utils/voicePlayer";
import { BriefingPlayer } from "./BriefingPlayer";

interface SectionVideosModalProps {
  open: boolean;
  initialSectionId?: SectionVideoId;
  authToken: string | null;
  onClose: () => void;
  onJumpToSection?: (id: SectionVideoId) => void;
}

export function SectionVideosModal({
  open,
  initialSectionId,
  authToken,
  onClose,
  onJumpToSection,
}: SectionVideosModalProps) {
  const [selectedId, setSelectedId] = useState<SectionVideoId>(
    initialSectionId ?? "teaching"
  );

  useEffect(() => {
    if (open && initialSectionId) {
      setSelectedId(initialSectionId);
    }
    if (!open) {
      stopVoicePlayback();
    }
  }, [open, initialSectionId]);

  const activeBriefing: SectionVideoBriefing = useMemo(
    () =>
      SECTION_VIDEO_BRIEFINGS.find((s) => s.id === selectedId) ??
      SECTION_VIDEO_BRIEFINGS[0],
    [selectedId]
  );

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
              stopVoicePlayback();
              onClose();
            }}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Section Videos"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-semibold text-slate-400 px-1">
              Choose a Briefing ({SECTION_VIDEO_BRIEFINGS.length})
            </p>
            <div className="space-y-2">
              {SECTION_VIDEO_BRIEFINGS.map((item) => {
                const isSelected = item.id === activeBriefing.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      unlockVoiceAudio();
                      setSelectedId(item.id);
                    }}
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

          <div className="lg:col-span-8">
            <BriefingPlayer
              briefing={activeBriefing}
              authToken={authToken}
              autoPlay={true}
              jumpLabel={jumpButtonLabel}
              onJump={
                onJumpToSection
                  ? () => onJumpToSection(activeBriefing.id)
                  : undefined
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
