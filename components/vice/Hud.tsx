import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BarChart3,
  Briefcase,
  ChevronLeft,
  Code,
  FileText,
  Heart,
  Landmark,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Radio,
  X,
} from "lucide-react";
import { featuredWork } from "../../data/featuredWork";
import { addMoney, depositCash, money, useWallet } from "./money";
import {
  ACHIEVEMENTS,
  COLLECTIBLES,
  findCollectible,
  findLoot,
  respawnLoot,
  LOOT,
  type LootId,
  onPopup,
  popup,
  unlock,
  useProgress,
  type Popup,
} from "./progress";
import { track } from "@vercel/analytics";
import { sfx } from "./sound";
import { makeBills, openTalk } from "./Overlays";
import s from "../../styles/Vice.module.css";

const EMAIL = "abdallahabusidu@gmail.com";
const PHONE = "+971527759096";
const WHATSAPP = "https://wa.link/27dibf";

// ---------- Popups: mission passed, achievements, cash, phone notifications
export function GamePopups() {
  const [big, setBig] = useState<Popup | null>(null);
  const [bills, setBills] = useState<React.CSSProperties[]>([]);
  const [toasts, setToasts] = useState<(Popup & { id: number })[]>([]);
  useEffect(
    () =>
      onPopup((p) => {
        if (p.kind === "passed") {
          sfx.cheat();
          setBills(makeBills(50));
          setBig(p);
          setTimeout(() => setBig(null), 3600);
          return;
        }
        const id = Math.random();
        if (p.kind !== "cash") sfx.whoosh();
        setToasts((t) => [...t.slice(-2), { ...p, id }]);
        setTimeout(
          () => setToasts((t) => t.filter((x) => x.id !== id)),
          p.kind === "cash" ? 1600 : 4200,
        );
      }),
    [],
  );
  return (
    <>
      {big?.kind === "passed" && (
        <div className={s.passedScreen} role="status">
          <div className={s.bills} aria-hidden="true">
            {bills.map((b, i) => (
              <i key={i} style={b}>
                $
              </i>
            ))}
          </div>
          <h2>Mission passed</h2>
          <p>{big.title}</p>
          <b>+{money(big.reward)}</b>
          <small>Respect +</small>
        </div>
      )}
      <ul className={s.popups} role="status">
        {toasts.map((t) => (
          <li key={t.id} className={s[`pop_${t.kind}`]}>
            {t.kind === "cash" && <b>+{money(t.amount)}</b>}
            {t.kind === "achievement" && (
              <>
                <i aria-hidden="true">★</i>
                <span>
                  <b>{t.title}</b>
                  {t.detail}
                </span>
              </>
            )}
            {t.kind === "notify" && (
              <>
                <i aria-hidden="true">
                  <MessageSquare size={18} />
                </i>
                <span>
                  <b>{t.app}</b>
                  {t.text}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

// ---------- Big location title when a new part of the page comes into view
const PLACES: Record<string, [string, string]> = {
  missions: ["Downtown", "Main missions"],
  postcards: ["The Palm", "Many faces"],
  story: ["Deira", "Criminal record"],
  contact: ["Dubai Marina", "Next chapter"],
  overview: ["Business Bay", "Mission file"],
};
export function LocationTitle() {
  const [place, setPlace] = useState<[string, string] | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let last = "";
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const id = e.target.id;
          if (!e.isIntersecting || id === last) return;
          last = id;
          setPlace(PLACES[id]);
          clearTimeout(timer);
          timer = setTimeout(() => setPlace(null), 2600);
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    Object.keys(PLACES).forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);
  return place ? (
    <p className={s.location} aria-hidden="true" key={place[0]}>
      <b>{place[0]}</b>
      <span>{place[1]}</span>
    </p>
  ) : null;
}

// ---------- Six-star chase: shoot six police vehicles before the timer runs out
type Cop = {
  id: number;
  kind: "car" | "drone" | "bike";
  x: number;
  y: number;
  dir: 1 | -1;
  lane: number;
  dead?: boolean;
};
const GOAL = 6;
const LIVES = 3;
const BOUNTY = 5000;
const CLOCK = 25;
const BEST_KEY = "vice-chase-best";
// fastest getaway in seconds, kept in this browser
const readBest = () => Number(localStorage.getItem(BEST_KEY)) || 0;
export function Chase({ done }: { done: (escaped: boolean) => void }) {
  const [left, setLeft] = useState(CLOCK);
  const [best] = useState(readBest);
  const [hits, setHits] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [hurt, setHurt] = useState(0);
  const dead = useRef(new Set<number>());
  const [cops, setCops] = useState<Cop[]>([]);
  const [holes, setHoles] = useState<{ id: number; x: number; y: number }[]>(
    [],
  );
  const aim = useRef<HTMLDivElement>(null);
  const shots = useRef(0);
  const field = useRef<HTMLDivElement>(null);
  // the clock
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, []);
  // cops keep coming: up to three at once, each escapes after a moment
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const spawn = () => {
      const kinds = ["car", "drone", "bike"] as const;
      const kind = kinds[Math.floor(Math.random() * 3)];
      const cop: Cop = {
        id: Math.random(),
        kind,
        x: 10 + Math.random() * 80,
        y: kind === "drone" ? 18 + Math.random() * 30 : 80 + Math.random() * 8,
        dir: Math.random() < 0.5 ? 1 : -1,
        // cars come down one of four lanes from the horizon
        lane: [-0.9, -0.35, 0.35, 0.9][Math.floor(Math.random() * 4)],
      };
      setCops((c) => [...c, cop]);
      // a cop nobody shot reaches you: it rams (car, bike) or fires (drone)
      const escape = setTimeout(
        () => {
          setCops((c) => c.filter((x) => x.id !== cop.id || x.dead));
          if (dead.current.has(cop.id)) return;
          sfx.boom();
          setLives((l) => l - 1);
          setHurt((n) => n + 1);
        },
        kind === "car" ? 4000 : 3400,
      );
      timers.push(escape, setTimeout(spawn, 1200 + Math.random() * 800));
    };
    timers.push(setTimeout(spawn, 500));
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (hits >= GOAL) {
      const time = CLOCK - left;
      if (!best || time < best) {
        localStorage.setItem(BEST_KEY, String(time));
        popup({ kind: "notify", app: "Getaway", text: `New record: ${time}s` });
      }
      track("chase", { result: "escaped", seconds: time });
      done(true);
    } else if (left <= 0 || lives <= 0) {
      track("chase", { result: "busted", hits });
      done(false);
    }
  }, [hits, left, lives, done, best]);
  const fire = (e: React.PointerEvent) => {
    sfx.shot();
    aim.current?.animate([{ scale: 1.5 }, { scale: 1 }], {
      duration: 160,
      easing: "ease-out",
    });
    const id = ++shots.current;
    setHoles((h) => [...h.slice(-12), { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => setHoles((h) => h.filter((x) => x.id !== id)), 1600);
  };
  const hit = (cop: Cop) => {
    if (cop.dead) return;
    dead.current.add(cop.id);
    addMoney("cash", BOUNTY);
    sfx.boom();
    field.current?.animate(
      [
        { translate: "-8px 5px" },
        { translate: "7px -6px" },
        { translate: "-4px 3px" },
        { translate: "0 0" },
      ],
      { duration: 300, easing: "ease-out" },
    );
    setHits((h) => h + 1);
    setCops((c) => c.map((x) => (x.id === cop.id ? { ...x, dead: true } : x)));
    setTimeout(() => setCops((c) => c.filter((x) => x.id !== cop.id)), 900);
  };
  // keyboard play: Space or Enter takes out the cop closest to reaching you
  const copsRef = useRef(cops);
  const hitRef = useRef(hit);
  useEffect(() => {
    copsRef.current = cops;
    hitRef.current = hit;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      sfx.shot();
      const target = copsRef.current.find((c) => !c.dead);
      if (target) hitRef.current(target);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <div
      className={s.chase}
      role="dialog"
      aria-modal="true"
      aria-label="Chase"
      onPointerDown={fire}
      onPointerMove={(e) => {
        if (aim.current)
          aim.current.style.translate = `${e.clientX}px ${e.clientY}px`;
      }}
    >
      <div ref={field} className={s.chaseField}>
        <p className={s.chaseHead}>
          <b>Take out the cops</b>
          <span>
            {hits}/{GOAL} down · {left}s ·{" "}
            <em aria-label={`${lives} lives left`}>
              {"♥".repeat(Math.max(lives, 0))}
              <s>{"♥".repeat(LIVES - Math.max(lives, 0))}</s>
            </em>
          </span>
          <small>
            Shoot them before they reach you · {money(BOUNTY)} each
            {best ? ` · Best getaway ${best}s` : ""}
          </small>
        </p>
        {hurt > 0 && (
          <i key={hurt} className={s.hurtFlash} aria-hidden="true" />
        )}
        {cops.map((c) => (
          <button
            key={c.id}
            className={`${s.cop} ${s[`cop_${c.kind}`]} ${c.dead ? s.copDead : ""}`}
            style={
              c.kind === "car"
                ? { ["--lane" as string]: c.lane }
                : {
                    left: `${c.x}%`,
                    top: `${c.y}%`,
                    ["--dir" as string]: c.dir,
                  }
            }
            onPointerDown={(e) => {
              fire(e);
              e.stopPropagation();
              hit(c);
            }}
            tabIndex={-1}
            aria-label={`Police ${c.kind}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/wanted/${c.kind}.webp`} alt="" draggable={false} />
            {c.dead && (
              <span className={s.explosion} aria-hidden="true">
                <i />
                <i />
                <i />
                <b>BOOM</b>
                <em>+{money(BOUNTY)}</em>
              </span>
            )}
          </button>
        ))}
        {holes.map((h) => (
          <i
            key={h.id}
            className={s.bulletHole}
            style={{ left: h.x, top: h.y }}
            aria-hidden="true"
          />
        ))}
      </div>
      <div ref={aim} className={s.crosshair} aria-hidden="true">
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="20" />
          <circle cx="32" cy="32" r="2.5" />
          <path d="M32 2v16M32 46v16M2 32h16M46 32h16" />
        </svg>
      </div>
    </div>
  );
}

// ---------- Skills wheel: a weapon-wheel style picker that filters the archive
const SKILLS = [
  "React",
  "Next.js",
  "React Native",
  "TypeScript",
  "Three.js",
  "NestJS",
  "Supabase",
  "Python",
];
export function SkillWheel({ close }: { close: () => void }) {
  const router = useRouter();
  const [hover, setHover] = useState(0);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
  const pick = (skill: string) => {
    unlock("skills");
    close();
    router.push(`/projects?q=${encodeURIComponent(skill)}`);
  };
  return (
    <div
      className={s.wheelBackdrop}
      onClick={(e) => e.target === e.currentTarget && close()}
      role="dialog"
      aria-modal="true"
      aria-label="Skills wheel"
    >
      <div className={s.wheel}>
        {SKILLS.map((k, i) => (
          <button
            key={k}
            style={{ ["--a" as string]: `${(i / SKILLS.length) * 360}deg` }}
            className={hover === i ? s.wheelOn : ""}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onClick={() => pick(k)}
            autoFocus={i === 0}
          >
            {k}
          </button>
        ))}
        <p className={s.wheelHub}>
          <b>{SKILLS[hover]}</b>
          <span>Show side quests</span>
        </p>
      </div>
    </div>
  );
}

// ---------- Hidden cassettes, one per area of the site
export function Cassette({ id }: { id: string }) {
  const p = useProgress();
  if (p.collectibles.includes(id)) return null;
  return (
    <button
      className={s.cassette}
      onClick={() => {
        sfx.cheat();
        popup({
          kind: "notify",
          app: "Collectible",
          text: `Hidden cassette ${p.collectibles.length + 1}/${COLLECTIBLES.length}`,
        });
        findCollectible(id);
      }}
      aria-label="Hidden cassette"
      title="Hidden cassette"
    >
      <Radio size={14} />
    </button>
  );
}

// ---------- WANTED cheat: poster slam, sirens, helicopter, then the chase
const BULLETINS = [
  "ALL UNITS: suspect is a senior engineer, considered highly employable",
  "Last seen shipping to production on a Friday",
  "Do not approach without a job offer",
];
export function WantedIntro({ done }: { done: () => void }) {
  useEffect(() => {
    sfx.siren();
    const boom = setTimeout(sfx.boom, 350);
    const end = setTimeout(done, 5200);
    return () => {
      clearTimeout(boom);
      clearTimeout(end);
    };
  }, [done]);
  return (
    <div className={s.wantedIntro} role="alert" aria-label="Wanted: six stars">
      <div className={s.sirenLights} aria-hidden="true" />
      <div className={s.wantedStars} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${0.9 + i * 0.18}s` }}>
            ★
          </i>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={s.wantedPoster}
        src="/wanted/poster.webp"
        alt="Wanted poster: Abdallah, dead or hired, reward $10,000,000"
      />
      <div className={s.heli} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/wanted/heli.webp" alt="" />
        <i />
      </div>
      <p className={s.bulletin}>
        <span>{BULLETINS.join("   ·   ")}</span>
      </p>
    </div>
  );
}

// ---------- Loot: real-looking pickups hidden on each page
// anchor: a selector on the page; x/y: where inside it, in %
const LOOT_SPOTS: Record<
  string,
  { id: LootId; anchor: string; x: number; y: number }[]
> = {
  "/": [
    { id: "cash", anchor: "#missions", x: 90, y: 1 },
    { id: "watch", anchor: "#postcards", x: 8, y: 6 },
    { id: "chain", anchor: "#story", x: 92, y: 40 },
  ],
  "/projects": [{ id: "keys", anchor: "main section", x: 88, y: 4 }],
  "/work/[slug]": [
    { id: "gold", anchor: "main", x: 93, y: 30 },
    { id: "diamond", anchor: "main", x: 5, y: 62 },
  ],
};

export function LootLayer() {
  const { pathname, asPath } = useRouter();
  const p = useProgress();
  const [hosts, setHosts] = useState<(HTMLElement | null)[]>([]);
  // on mission pages each piece lives on one mission only
  const slug = asPath.split(/[?#]/)[0].split("/")[2];
  const spots = (LOOT_SPOTS[pathname] ?? []).filter(
    (sp) =>
      pathname !== "/work/[slug]" ||
      (sp.id === "gold" ? slug === "intella" : slug === "eunx"),
  );
  useEffect(() => {
    const found = spots.map((sp) => {
      const el = document.querySelector<HTMLElement>(sp.anchor);
      if (el && getComputedStyle(el).position === "static")
        el.style.position = "relative";
      return el;
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHosts(found);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asPath]);
  const [grabbed, setGrabbed] = useState<string[]>([]);
  // check for a new round of loot every 20 s
  useEffect(() => {
    respawnLoot();
    const id = setInterval(respawnLoot, 20000);
    return () => clearInterval(id);
  }, []);
  // a new round clears what was grabbed and moves every piece
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!p.loot.length) setGrabbed([]);
  }, [p.loot.length]);
  const shift = (i: number, span: number) =>
    p.lootRound ? (((p.lootRound * 37 + i * 53) % 100) / 100 - 0.5) * span : 0;
  return (
    <>
      {spots.map((sp, i) => {
        const host = hosts[i];
        if (!host || (p.loot.includes(sp.id) && !grabbed.includes(sp.id)))
          return null;
        const item = LOOT[sp.id];
        return createPortal(
          <button
            key={sp.id}
            className={`${s.loot} ${grabbed.includes(sp.id) ? s.lootGrabbed : ""}`}
            style={{
              left: `${Math.min(94, Math.max(6, sp.x + shift(i, 60)))}%`,
              top: `${Math.min(90, Math.max(1, sp.y + shift(i + 3, 40)))}%`,
            }}
            onClick={() => {
              if (grabbed.includes(sp.id)) return;
              sfx.cheat();
              setGrabbed((g) => [...g, sp.id]);
              findLoot(sp.id);
            }}
            aria-label={`Pick up: ${item.name}`}
            title={item.name}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.img} alt="" width={72} height={72} />
            <span>+{money(item.value)}</span>
          </button>,
          host,
          sp.id,
        );
      })}
    </>
  );
}

// ---------- Phone: home screen plus apps that open inside it
const LINKS = [
  { name: "Mail", icon: Mail, href: `mailto:${EMAIL}` },
  { name: "CV", icon: FileText, href: "/cv" },
  { name: "GitHub", icon: Code, href: "https://github.com/abdallahabusidu" },
  {
    name: "LinkedIn",
    icon: Briefcase,
    href: "https://linkedin.com/in/abdallahabusidu",
  },
  {
    name: "YouTube",
    icon: Play,
    href: "https://www.youtube.com/@CodewithPosidoon",
  },
];
const APPS = [
  { name: "Feed", icon: Heart },
  { name: "Messages", icon: MessageSquare },
  { name: "Bank", icon: Landmark },
  { name: "Stats", icon: BarChart3 },
] as const;
type App = (typeof APPS)[number]["name"];

function useDubaiTime() {
  const [t, setT] = useState("21:00");
  useEffect(() => {
    const tick = () =>
      setT(
        new Date().toLocaleTimeString("en-GB", {
          timeZone: "Asia/Dubai",
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export function PhoneScreen() {
  const w = useWallet();
  const time = useDubaiTime();
  const [app, setApp] = useState<App | null>(null);
  const open = (a: App) => {
    unlock("phone");
    setApp(a);
  };
  return (
    <div className={s.phone}>
      <div className={s.phoneBar} aria-hidden="true">
        <span>{time}</span>
        <span>DXB 5G ▮▮▮</span>
      </div>
      {app ? (
        <div className={s.appScreen}>
          <button className={s.appBack} onClick={() => setApp(null)}>
            <ChevronLeft size={18} /> {app}
          </button>
          {app === "Feed" && <Feed />}
          {app === "Messages" && <Messages />}
          {app === "Bank" && <Bank />}
          {app === "Stats" && <Stats />}
        </div>
      ) : (
        <>
          <p className={s.phoneTitle}>Abdallah</p>
          <div className={s.bankWidget}>
            <span>Creek Bank · Dubai</span>
            <b>{money(w.bank)}</b>
            <small>
              Cash {money(w.cash)} · Stash {money(w.stash)}
            </small>
          </div>
          <ul className={s.apps}>
            {APPS.map(({ name, icon: Icon }) => (
              <li key={name}>
                <button onClick={() => open(name)}>
                  <i aria-hidden="true">
                    <Icon size={34} strokeWidth={2.6} />
                  </i>
                  {name}
                </button>
              </li>
            ))}
            {LINKS.map(({ name, icon: Icon, href }) => (
              <li key={name}>
                <a href={href}>
                  <i aria-hidden="true">
                    <Icon size={34} strokeWidth={2.6} />
                  </i>
                  {name}
                </a>
              </li>
            ))}
          </ul>
          <div className={s.dock}>
            <a href={`tel:${PHONE}`}>
              <i aria-hidden="true">
                <Phone size={34} strokeWidth={2.6} />
              </i>
              Call
            </a>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
              <i aria-hidden="true">
                <MessageCircle size={34} strokeWidth={2.6} />
              </i>
              WhatsApp
            </a>
          </div>
        </>
      )}
    </div>
  );
}

function Feed() {
  return (
    <ul className={s.feed} data-lenis-prevent>
      {featuredWork.map((m, i) => (
        <li key={m.slug}>
          <p>
            <b>@abdallah</b> · {m.category.split(" · ")[0]}
          </p>
          <a href={`/work/${m.slug}`}>
            <img
              src={m.image}
              srcSet={`${m.image.replace(".webp", "-m.webp")} 800w, ${m.image} 1800w`}
              sizes="(max-width: 768px) 90vw, 40vw"
              alt={m.title}
              loading="lazy"
              decoding="async"
            />
          </a>
          <p>
            <Heart size={14} /> {(9.4 - i * 1.1).toFixed(1)}k · <b>{m.title}</b>{" "}
            {m.summary}
          </p>
        </li>
      ))}
    </ul>
  );
}

const THREAD = [
  ["them", "Saw your missions. The Eunx one is exactly what we need."],
  ["them", "Are you open to new work?"],
  ["me", "Always. Send me the brief 👋"],
  ["them", "What's the fastest way to reach you?"],
  ["me", "WhatsApp or email. I reply the same day."],
];
function Messages() {
  const [shown, setShown] = useState(1);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: 9999, behavior: "smooth" });
    if (shown >= THREAD.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), 1100);
    return () => clearTimeout(id);
  }, [shown]);
  return (
    <>
      <ul className={s.thread} ref={list} data-lenis-prevent>
        {THREAD.slice(0, shown).map(([who, text], i) => (
          <li key={i} className={who === "me" ? s.me : ""}>
            {text}
          </li>
        ))}
        {shown < THREAD.length && <li className={s.typing}>• • •</li>}
      </ul>
      <button className={s.appCta} onClick={() => openTalk()}>
        Reply on WhatsApp
      </button>
    </>
  );
}

function Bank() {
  const w = useWallet();
  return (
    <div className={s.bankApp}>
      <span>Creek Bank · Dubai</span>
      <b>{money(w.bank)}</b>
      <dl>
        <dt>Cash on hand</dt>
        <dd>{money(w.cash)}</dd>
        <dt>Stash</dt>
        <dd>{money(w.stash)}</dd>
      </dl>
      <button className={s.appCta} onClick={depositCash} disabled={!w.cash}>
        Deposit cash
      </button>
      <small>Cash is lost when you get busted. The bank keeps it safe.</small>
    </div>
  );
}

function Stats() {
  const p = useProgress();
  const ach = Object.keys(ACHIEVEMENTS) as (keyof typeof ACHIEVEMENTS)[];
  const total = featuredWork.length + ach.length + COLLECTIBLES.length;
  const done =
    p.missions.length + p.achievements.length + p.collectibles.length;
  const [now] = useState(() => Date.now());
  const minutes = p.since ? Math.round((now - p.since) / 60000) : 0;
  return (
    <div className={s.statsApp} data-lenis-prevent>
      <p className={s.completion}>
        <b>{Math.round((done / total) * 100)}%</b> complete
      </p>
      <dl>
        <dt>Missions passed</dt>
        <dd>
          {p.missions.length}/{featuredWork.length}
        </dd>
        <dt>Cassettes found</dt>
        <dd>
          {p.collectibles.length}/{COLLECTIBLES.length}
        </dd>
        <dt>Cheats used</dt>
        <dd>{p.cheats}</dd>
        <dt>Money earned</dt>
        <dd>{money(p.earned)}</dd>
        <dt>Time in the city</dt>
        <dd>{minutes} min</dd>
      </dl>
      <ul className={s.trophies}>
        {ach.map((id) => (
          <li key={id} className={p.achievements.includes(id) ? s.got : ""}>
            <b>{ACHIEVEMENTS[id][0]}</b>
            <span>{ACHIEVEMENTS[id][1]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
