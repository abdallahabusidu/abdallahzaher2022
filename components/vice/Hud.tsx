import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Briefcase,
  Camera,
  ChevronLeft,
  Code,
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
import { depositCash, money, useWallet } from "./money";
import {
  ACHIEVEMENTS,
  COLLECTIBLES,
  findCollectible,
  onPopup,
  popup,
  unlock,
  useProgress,
  type Popup,
} from "./progress";
import { sfx } from "./sound";
import s from "../../styles/Vice.module.css";

const EMAIL = "abdallahabusidu@gmail.com";
const PHONE = "+971527759096";
const WHATSAPP = "https://wa.link/27dibf";

// ---------- Popups: mission passed, achievements, cash, phone notifications
export function GamePopups() {
  const [big, setBig] = useState<Popup | null>(null);
  const [toasts, setToasts] = useState<(Popup & { id: number })[]>([]);
  useEffect(
    () =>
      onPopup((p) => {
        if (p.kind === "passed") {
          sfx.cheat();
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

// ---------- Six-star chase: tap three getaway markers before the timer runs out
export function Chase({ done }: { done: (escaped: boolean) => void }) {
  const [left, setLeft] = useState(10);
  const [hits, setHits] = useState(0);
  const [spot, setSpot] = useState([50, 50]);
  const move = () =>
    setSpot([12 + Math.random() * 76, 22 + Math.random() * 60]);
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (hits >= 3) done(true);
    else if (left <= 0) done(false);
  }, [hits, left, done]);
  return (
    <div className={s.chase} role="dialog" aria-modal="true" aria-label="Chase">
      <p className={s.chaseHead}>
        <b>Lose the cops</b>
        <span>
          Hit the getaway markers · {hits}/3 · {left}s
        </span>
      </p>
      <button
        className={s.getaway}
        style={{ left: `${spot[0]}%`, top: `${spot[1]}%` }}
        onClick={() => {
          sfx.click();
          setHits((h) => h + 1);
          move();
        }}
        aria-label="Getaway marker"
        autoFocus
      />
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

// ---------- Photo mode: filter the key art and save it as a wallpaper
const FILTERS: [string, string][] = [
  ["Vivid", "saturate(1.4) contrast(1.1)"],
  ["Sunset", "sepia(0.35) saturate(1.6) hue-rotate(-15deg)"],
  ["Noir", "grayscale(1) contrast(1.3)"],
  ["VHS", "saturate(1.8) hue-rotate(20deg) blur(0.6px)"],
];
export function PhotoMode({ close }: { close: () => void }) {
  const [f, setF] = useState(0);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
  const save = () => {
    const img = new Image();
    img.src = "/art/hero-world.webp";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d")!;
      ctx.filter = FILTERS[f][1];
      ctx.drawImage(img, 0, 0);
      ctx.filter = "none";
      ctx.fillStyle = "#fff";
      ctx.font = `${Math.round(c.width / 28)}px Impact, sans-serif`;
      ctx.fillText("ABDALLAH ZAHER · DUBAI", c.width * 0.04, c.height * 0.93);
      const a = document.createElement("a");
      a.download = "abdallah-zaher-dubai.png";
      a.href = c.toDataURL("image/png");
      a.click();
      unlock("photo");
    };
  };
  return (
    <div
      className={s.photoMode}
      role="dialog"
      aria-modal="true"
      aria-label="Photo mode"
    >
      <img
        src="/art/hero-world.webp"
        alt=""
        style={{ filter: FILTERS[f][1] }}
      />
      <p className={s.photoStamp}>Abdallah Zaher · Dubai</p>
      <div className={s.photoBar}>
        {FILTERS.map(([name], i) => (
          <button key={name} aria-pressed={f === i} onClick={() => setF(i)}>
            {name}
          </button>
        ))}
        <button className={s.photoSave} onClick={save}>
          <Camera size={16} /> Save
        </button>
        <button onClick={close} aria-label="Close photo mode" autoFocus>
          <X size={16} />
        </button>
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

// ---------- Phone: home screen plus apps that open inside it
const LINKS = [
  { name: "Mail", icon: Mail, href: `mailto:${EMAIL}` },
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

export function PhoneScreen({ openCamera }: { openCamera: () => void }) {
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
            <li>
              <button onClick={openCamera}>
                <i aria-hidden="true">
                  <Camera size={34} strokeWidth={2.6} />
                </i>
                Camera
              </button>
            </li>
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
            <img src={m.image} alt={m.title} loading="lazy" />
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
      <a
        className={s.appCta}
        href={WHATSAPP}
        target="_blank"
        rel="noopener noreferrer"
      >
        Reply on WhatsApp
      </a>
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
