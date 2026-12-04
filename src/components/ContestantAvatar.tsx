import { useState } from "react";

interface ContestantAvatarProps {
  id: string;
  name: string;
  portraitUrl?: string;
  totemColor: string;
  size?: "sm" | "md" | "lg";
  eliminated?: boolean;
}

export function ContestantAvatar({
  id,
  name,
  portraitUrl,
  totemColor,
  size = "md",
  eliminated = false,
}: ContestantAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === "sm"
      ? "w-11 h-11"
      : size === "lg"
        ? "w-20 h-20"
        : "w-14 h-14";

  const showImage = Boolean(portraitUrl) && !imgFailed;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#1B272E] ${dims} ${
        eliminated ? "grayscale opacity-50" : ""
      }`}
    >
      {showImage ? (
        <img
          src={portraitUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center"
          style={{
            background: `radial-gradient(circle at 30% 25%, ${totemColor}33, #131C22 80%)`,
          }}
        >
          {id === "player" ? (
            <svg viewBox="0 0 48 48" className="h-7 w-7" aria-hidden="true">
              <path
                d="M24 6L36 16L31 38H17L12 16L24 6Z"
                fill="none"
                stroke={totemColor}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="24" cy="21" r="4.5" fill={totemColor} />
              <path
                d="M17 31C19 27.5 29 27.5 31 31"
                fill="none"
                stroke={totemColor}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          ) : id === "lyra" ? (
            <svg viewBox="0 0 48 48" className="h-7 w-7" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r="14"
                fill="none"
                stroke={totemColor}
                strokeWidth="2.2"
              />
              <path
                d="M16 26C19 31 29 31 32 26"
                fill="none"
                stroke={totemColor}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="19" cy="19" r="2" fill={totemColor} />
              <circle cx="29" cy="19" r="2" fill={totemColor} />
            </svg>
          ) : (
            <svg viewBox="0 0 48 48" className="h-7 w-7" aria-hidden="true">
              <rect
                x="11"
                y="11"
                width="26"
                height="26"
                rx="5"
                fill="none"
                stroke={totemColor}
                strokeWidth="2.2"
              />
              <path
                d="M17 20H31M17 26H27M17 32H23"
                stroke={totemColor}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}
