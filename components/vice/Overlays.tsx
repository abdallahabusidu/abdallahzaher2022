import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { featuredWork } from "../../data/featuredWork";
import { STATIONS, sfx, stationIndex, tuneTo } from "./sound";
import { track } from "@vercel/analytics";
import { earn, madeContact, unlock } from "./progress";
import { money } from "./money";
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
  // first look at each mission pays a little cash
  useEffect(() => {
    const key = `vice-seen-${work.slug}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    earn(500);
  }, [work.slug]);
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
        <img
          src={work.image}
          srcSet={`${work.image.replace(".webp", "-m.webp")} 800w, ${work.image} 1800w`}
          sizes="(max-width: 768px) 100vw, 50vw"
          alt=""
          decoding="async"
        />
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
  [22, 44],
  [84, 70],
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
    unlock("map");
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

// Radio selector: station tiles across the top, the world blurred behind
const heard = new Set<number>();

export function RadioWheel({
  on,
  setOn,
  close,
}: {
  on: boolean;
  setOn: (on: boolean) => Promise<void>;
  close: () => void;
}) {
  useEscape(close);
  const [pick, setPick] = useState(stationIndex);
  const choose = async (i: number) => {
    const next = (i + STATIONS.length) % STATIONS.length;
    if (!on) await setOn(true);
    tuneTo(next);
    setPick(next);
    heard.add(next);
    if (heard.size >= STATIONS.length) unlock("radio");
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") choose(pick - 1);
      if (e.key === "ArrowRight") choose(pick + 1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  const st = STATIONS[pick];
  return (
    <div
      className={s.radioWheel}
      role="dialog"
      aria-modal="true"
      aria-label="Radio"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className={s.radioBar}>
        <button
          className={s.radioArrow}
          onClick={() => choose(pick - 1)}
          aria-label="Previous station"
        >
          ‹
        </button>
        {STATIONS.map((x, i) => (
          <button
            key={x.name}
            className={`${s.station} ${s[`station${i}`]}`}
            aria-pressed={on && i === pick}
            aria-label={x.name}
            onClick={() => choose(i)}
          >
            <span aria-hidden="true">
              {x.name.split(" ").slice(0, -1).join(" ")}
            </span>
          </button>
        ))}
        <button
          className={s.radioArrow}
          onClick={() => choose(pick + 1)}
          aria-label="Next station"
        >
          ›
        </button>
        <button
          className={s.radioOff}
          onClick={async () => {
            await setOn(false);
            close();
          }}
        >
          <X size={16} /> Turn off
        </button>
      </div>
      <div className={s.nowPlaying} aria-live="polite">
        <b>{on ? st.name : "Radio off"}</b>
        {on && (
          <>
            <span>{st.track}</span>
            <span>{st.artist}</span>
          </>
        )}
      </div>
    </div>
  );
}

// "Let's talk": a short brief that opens WhatsApp with the message filled in
const WA_NUMBER = "971527759096";
const TALK_TYPES = [
  "Mobile app",
  "Web app / dashboard",
  "AI product",
  "Full-time role",
  "Freelance / contract",
  "Something else",
];
const BUDGETS = ["Not sure yet", "< $5k", "$5k – $15k", "$15k – $50k", "$50k+"];

// Falling banknotes: each gets its own size, speed, spin and drift
export const makeBills = (count: number) =>
  Array.from({ length: count }, () => {
    const r = Math.random;
    return {
      left: `${r() * 100}%`,
      scale: (0.55 + r() * 0.95).toFixed(2),
      animationDuration: `${(1.8 + r() * 3.2).toFixed(2)}s`,
      animationDelay: `${(-r() * 5).toFixed(2)}s`,
      ["--spin" as string]: `${Math.round((r() - 0.5) * 1440)}deg`,
      ["--drift" as string]: `${Math.round((r() - 0.5) * 320)}px`,
      ["--tilt" as string]: `${Math.round(r() * 360)}deg`,
      zIndex: r() < 0.25 ? 1 : -1,
    } as React.CSSProperties;
  });

export const openTalk = (about = "") =>
  dispatchEvent(new CustomEvent("vice-talk", { detail: about }));

export function TalkForm({
  about,
  close,
}: {
  about: string;
  close: () => void;
}) {
  useEscape(close);
  const [sent, setSent] = useState<{ name: string; first: boolean } | null>(
    null,
  );
  // "Back to the city": the screen irises shut on the button, then closes
  const [leaving, setLeaving] = useState<{ x: number; y: number } | null>(null);
  const leave = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (leaving) return;
    setLeaving({ x: e.clientX, y: e.clientY });
    sfx.whoosh();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(close, reduce ? 0 : 1700);
  };
  // the money wall: big notes that pile in until the screen is covered
  const [wall] = useState(() =>
    Array.from({ length: 168 }, (_, i) => {
      const r = Math.random;
      return {
        left: `${(i % 14) * 7.4 - 4 + r() * 4}%`,
        top: `${Math.floor(i / 14) * 8.6 - 5 + r() * 4}%`,
        ["--tilt" as string]: `${Math.round((r() - 0.5) * 70)}deg`,
        animationDelay: `${(r() * 0.55).toFixed(2)}s, ${(0.95 + r() * 0.35).toFixed(2)}s`,
      } as React.CSSProperties;
    }),
  );
  // a click anywhere on the finale blows up a wad of cash
  const [bursts, setBursts] = useState<
    { id: number; x: number; y: number; notes: React.CSSProperties[] }[]
  >([]);
  const boom = (e: React.PointerEvent) => {
    const id = Math.random();
    const notes = Array.from({ length: 16 }, () => {
      const a = Math.random() * Math.PI * 2;
      const d = 90 + Math.random() * 220;
      return {
        ["--dx" as string]: `${Math.round(Math.cos(a) * d)}px`,
        ["--dy" as string]: `${Math.round(Math.sin(a) * d - 60)}px`,
        ["--spin" as string]: `${Math.round((Math.random() - 0.5) * 900)}deg`,
        scale: (0.6 + Math.random() * 0.8).toFixed(2),
      } as React.CSSProperties;
    });
    setBursts((b) => [
      ...b.slice(-6),
      { id, x: e.clientX, y: e.clientY, notes },
    ]);
    sfx.click();
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1100);
  };
  const [bills] = useState(() => makeBills(60));
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    const details = [
      `*Name:* ${f.name}`,
      f.company && `*Company:* ${f.company}`,
      f.role && `*Role:* ${f.role}`,
      f.email && `*Email:* ${f.email}`,
      `*Looking for:* ${f.type}`,
      f.budget && `*Budget:* ${f.budget}`,
      f.timeline && `*Timeline:* ${f.timeline}`,
      about && `*About:* ${about}`,
    ].filter(Boolean);
    const text = [
      "Hi Abdallah, I found you through your portfolio.",
      details.join("\n"),
      f.message,
    ].join("\n\n");
    window.open(
      `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
    sfx.cheat();
    track("contact_sent");
    setSent({ name: f.name.split(" ")[0], first: madeContact() });
  };
  if (sent)
    return (
      <div
        className={`${s.contactMade} ${leaving ? s.leaving : ""}`}
        style={
          leaving
            ? ({
                ["--ox" as string]: `${leaving.x}px`,
                ["--oy" as string]: `${leaving.y}px`,
              } as React.CSSProperties)
            : undefined
        }
        onPointerDown={(e) => !leaving && boom(e)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="made-title"
      >
        <div className={s.bills} aria-hidden="true">
          {bills.map((b, i) => (
            <i key={i} style={b}>
              $
            </i>
          ))}
        </div>
        {leaving && (
          <div className={s.moneyWall} aria-hidden="true">
            {wall.map((n, i) => (
              <i key={i} style={n}>
                $
              </i>
            ))}
          </div>
        )}
        {bursts.map((b) => (
          <span
            key={b.id}
            className={s.burst}
            style={{ left: b.x, top: b.y }}
            aria-hidden="true"
          >
            <em />
            {b.notes.map((n, i) => (
              <i key={i} style={n}>
                $
              </i>
            ))}
          </span>
        ))}
        <p className={s.eyebrow}>Mission complete</p>
        <h2 id="made-title">Contact made</h2>
        <p>
          Nice one, {sent.name}. Your message is on its way to Abdallah&apos;s
          phone. Expect a reply soon.
        </p>
        {sent.first && <b>+{money(100000)}</b>}
        <small>Wanted level cleared · Respect maxed</small>
        <button
          className={s.primary}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={leave}
          autoFocus
        >
          Back to the city <ArrowUpRight size={16} />
        </button>
      </div>
    );
  return (
    <div
      className={`${s.pause} ${s.talk}`}
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="talk-title"
    >
      <div className={s.pauseHead}>
        <p className={s.eyebrow}>New contact · WhatsApp</p>
        <button className={s.close} onClick={close} aria-label="Close">
          <X size={22} />
        </button>
      </div>
      <h2 id="talk-title">Let’s talk</h2>
      <p className={s.talkLead}>
        Fill this in and WhatsApp opens with your message ready. Just press
        send.
      </p>
      <form className={s.talkForm} onSubmit={send}>
        <label>
          Your name *
          <input name="name" required autoFocus autoComplete="name" />
        </label>
        <label>
          Company
          <input name="company" autoComplete="organization" />
        </label>
        <label>
          Your role
          <input name="role" placeholder="CTO, founder, recruiter…" />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" />
        </label>
        <label>
          Looking for *
          <select
            name="type"
            required
            defaultValue={about ? TALK_TYPES[0] : ""}
          >
            <option value="" disabled>
              Choose one
            </option>
            {TALK_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Budget
          <select name="budget" defaultValue="">
            <option value="">Skip</option>
            {BUDGETS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Timeline
          <input name="timeline" placeholder="ASAP, next month, Q3…" />
        </label>
        <label className={s.talkWide}>
          Message *
          <textarea
            name="message"
            required
            rows={4}
            defaultValue={about ? `I'd like to talk about ${about}.` : ""}
            placeholder="A few lines about the project or the role"
          />
        </label>
        <button className={s.primary} type="submit">
          Send on WhatsApp <ArrowUpRight size={16} />
        </button>
      </form>
    </div>
  );
}

// Cheat book: every code with a button that types it for you
const CHEAT_BOOK = [
  ["WANTED", "Six stars, a wanted poster and a chase"],
  ["CASH", "+$250,000 cash"],
  ["BANK", "+$1,000,000 in the bank"],
  ["STASH", "+$100,000 in the stash"],
  ["RAIN", "Monsoon over the city (toggle)"],
  ["NIGHT", "Midnight mode (toggle)"],
  ["BOSS", "Boss mode (toggle)"],
  ["GRAVITY", "Zero gravity (toggle)"],
  ["DISCO", "Disco lights (toggle)"],
] as const;

export function CheatMenu({ close }: { close: () => void }) {
  useEscape(close);
  const run = (code: string) => {
    close();
    // the cheat listener reads keys, so type the code for the visitor
    setTimeout(() => {
      for (const key of code.toLowerCase())
        dispatchEvent(new KeyboardEvent("keydown", { key }));
    }, 250);
  };
  return (
    <div className={s.cheatBackdrop} onClick={close}>
      <div
        className={s.cheatMenu}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cheat-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={s.pauseHead}>
          <p className={s.eyebrow} id="cheat-title">
            Cheat codes
          </p>
          <button className={s.close} onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <p className={s.cheatHint}>
          Type a code anywhere on the site, or press Run.
        </p>
        <ul>
          {CHEAT_BOOK.map(([code, what]) => (
            <li key={code}>
              <code>{code}</code>
              <span>{what}</span>
              <button onClick={() => run(code)}>Run</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
