import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { featuredWork } from "../../data/featuredWork";
import { sfx } from "./sound";
import s from "../../styles/Vice.module.css";

type Work = (typeof featuredWork)[number];

// Escape closes any overlay
function useEscape(close: () => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
}

const TABS = ["Brief", "My role", "Features"] as const;

// A mission opened as a game pause menu
export function PauseMenu({ work, close }: { work: Work; close: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Brief");
  useEscape(close);
  return (
    <div
      className={s.pause}
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      style={{ ["--accent" as string]: work.color }}
    >
      <div className={s.pauseHead}>
        <p className={s.eyebrow}>Paused · {work.category}</p>
        <button
          className={s.close}
          onClick={close}
          aria-label="Resume"
          autoFocus
        >
          <X size={22} />
        </button>
      </div>
      <h2 id="pause-title">{work.title}</h2>
      <div className={s.tabs} role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className={s.pauseBody} role="tabpanel">
        <img src={work.image} alt="" />
        <div>
          {tab === "Brief" && (
            <>
              <p className={s.summary}>{work.summary}</p>
              <p>{work.detail}</p>
            </>
          )}
          {tab === "My role" && <p>{work.contribution}</p>}
          {tab === "Features" && (
            <ul>
              {work.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
          <Link href={`/work/${work.slug}`} className={s.missionLink}>
            Full mission file <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
      <p className={s.pauseHint}>Esc to resume</p>
    </div>
  );
}

// Pin spots on the stylised map, in % of its width and height
const PINS = [
  [20, 64],
  [46, 50],
  [62, 76],
  [82, 56],
];

// The hero minimap opened full screen, with a pin per mission
export function CityMap({ close }: { close: () => void }) {
  useEscape(close);
  const go = (slug: string) => {
    close();
    sfx.click();
    document.getElementById(`mission-${slug}`)?.scrollIntoView();
  };
  return (
    <div
      className={s.map}
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-title"
    >
      <div className={s.pauseHead}>
        <h2 id="map-title" className={s.eyebrow}>
          Map · Missions
        </h2>
        <button
          className={s.close}
          onClick={close}
          aria-label="Close map"
          autoFocus
        >
          <X size={22} />
        </button>
      </div>
      <div className={s.mapBoard}>
        <svg viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true">
          <path className={s.mapSea} d="M0 0h100v70H0z" />
          <path
            className={s.mapLand}
            d="M0 70V34c8-2 14-8 22-9s12 4 20 1 10-10 18-11 14 5 22 2 12-7 18-8v61z"
          />
          <path
            className={s.mapRoad}
            d="M4 60c18-6 30-20 46-22s30 8 46-4M30 70c4-14 14-24 26-30M64 70c0-10 6-20 14-26"
          />
        </svg>
        {featuredWork.map((w, i) => (
          <button
            key={w.slug}
            className={s.mapPin}
            style={{
              left: `${PINS[i % PINS.length][0]}%`,
              top: `${PINS[i % PINS.length][1]}%`,
              ["--accent" as string]: w.color,
            }}
            onClick={() => go(w.slug)}
          >
            <i aria-hidden="true">{i + 1}</i>
            <span>{w.title}</span>
          </button>
        ))}
      </div>
      <p className={s.pauseHint}>Pick a pin to drive there · Esc to close</p>
    </div>
  );
}
