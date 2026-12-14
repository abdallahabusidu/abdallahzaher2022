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
// Pin spots on the map art (percent of width, height) and the player's spot
const PINS = [
  [40, 24],
  [58, 56],
  [74, 34],
  [36, 82],
];
const YOU = [48, 70];
const DISTRICTS = [
  ["The Palm", 14, 50],
  ["Marina", 22, 76],
  ["Downtown", 44, 46],
  ["Creek", 70, 9],
  ["Dunes", 88, 62],
];

export function CityMap({ close }: { close: () => void }) {
  useEscape(close);
  const [active, setActive] = useState(0);
  const go = (slug: string) => {
    close();
    sfx.click();
    document.getElementById(`mission-${slug}`)?.scrollIntoView();
  };
  const [tx, ty] = PINS[active % PINS.length];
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
      <div className={s.mapLayout}>
        <ol className={s.mapLegend}>
          {featuredWork.map((w, i) => (
            <li key={w.slug}>
              <button
                aria-current={i === active}
                style={{ ["--accent" as string]: w.color }}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => go(w.slug)}
              >
                <i aria-hidden="true">{i + 1}</i>
                <span>
                  <b>{w.title}</b>
                  {w.category}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className={s.mapBoard}>
          {DISTRICTS.map(([name, x, y]) => (
            <span
              key={name}
              className={s.district}
              style={{ left: `${x}%`, top: `${y}%` }}
              aria-hidden="true"
            >
              {name}
            </span>
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              key={active}
              className={s.mapRoute}
              d={`M${YOU[0]} ${YOU[1]} L${YOU[0]} ${ty} L${tx} ${ty}`}
            />
          </svg>
          <span
            className={s.you}
            style={{ left: `${YOU[0]}%`, top: `${YOU[1]}%` }}
            aria-hidden="true"
          />
          {featuredWork.map((w, i) => (
            <button
              key={w.slug}
              className={`${s.mapPin} ${i === active ? s.mapPinOn : ""}`}
              style={{
                left: `${PINS[i % PINS.length][0]}%`,
                top: `${PINS[i % PINS.length][1]}%`,
                ["--accent" as string]: w.color,
              }}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(w.slug)}
              aria-label={`Drive to ${w.title}`}
            >
              <i aria-hidden="true">{i + 1}</i>
              <span aria-hidden="true">{w.title}</span>
            </button>
          ))}
          <span className={s.compass} aria-hidden="true">
            N
          </span>
        </div>
      </div>
      <p className={s.pauseHint}>
        Pick a mission to set a route and drive there · Esc to close
      </p>
    </div>
  );
}
