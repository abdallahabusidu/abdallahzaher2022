import dynamic from "next/dynamic";
import Link from "next/link";
import { Anton, Lalezar, Mr_Dafoe } from "next/font/google";
import {
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowUpRight,
  Car,
  Cctv,
  Crosshair,
  Fingerprint,
  Gamepad2,
  Gem,
  Landmark,
  Shirt,
  Smartphone,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { track } from "@vercel/analytics";
import { setSound, sfx, soundOn } from "./sound";
import { setLang, useLang } from "./lang";
import { CheatMenu, RadioWheel, TalkForm, openTalk } from "./Overlays";
import {
  addMoney,
  getWallet,
  money,
  useWallet,
  type Wallet as Accounts,
} from "./money";
import Collage from "./Collage";
import {
  Cassette,
  Chase,
  GamePopups,
  LocationTitle,
  LootLayer,
  WantedIntro,
  PhoneScreen,
  SkillWheel,
} from "./Hud";
import { countCheat, earn, popup, unlock } from "./progress";
import s from "../../styles/Vice.module.css";

gsap.registerPlugin(ScrollTrigger);

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--display",
});

// Arabic display face for the Arabic version (only downloaded when used)
const arabic = Lalezar({
  weight: "400",
  subsets: ["arabic", "latin"],
  variable: "--ar-display",
  preload: false,
});

// neon script for the intro's city name
const script = Mr_Dafoe({
  weight: "400",
  subsets: ["latin"],
  variable: "--script",
});

// WebGL loads after the page; the CSS sunset is the poster until then (guide ch. 10–12)
const ViceScene = dynamic(() => import("./ViceScene"), { ssr: false });
// Phones get the painted (non-WebGL) world: no three.js, no shader
const PaintedWorld = dynamic(() => import("./PaintedWorld"), { ssr: false });
const isPhone = () =>
  matchMedia("(max-width: 768px), (pointer: coarse)").matches;
const noSubscribe = () => () => {};

// First visit: a 3s loading screen (1.8s on phones). Back again: under a second.
const loadMs = () =>
  localStorage.getItem("vice-seen")
    ? 800
    : matchMedia("(max-width: 768px)").matches
      ? 1800
      : 3000;

export const EMAIL = "abdallahabusidu@gmail.com";
export const PHONE = "+971527759096";
export const WHATSAPP = "https://wa.link/27dibf";
// Solid A (with its counter) and Z, filled with a sunset and palm shadows
const LOGO_A = "M3 62 27 2h16l24 60H51l-4-12H23l-4 12zM28 38h14L35 17z";
const LOGO_Z = "M72 2h54v12L92 50h34v12H70V50l34-36H72z";

const TIPS = [
  "Tip: every mission on this site is a real product that shipped.",
  "Tip: scroll slowly through the intro. The sun is worth watching.",
  "Tip: the archive holds every side quest, not just the main missions.",
  "Tip: turn the sound on for the full drive.",
  "Tip: a clear brief is the fastest car in the city.",
  "Tip: type RAIN, NIGHT or BOSS anywhere on the site.",
  "Tip: short on cash? Type CASH, BANK or STASH.",
  "Tip: try GRAVITY or DISCO. Nobody will know.",
  "Tip: five hidden cassettes are scattered around the city.",
  "Tip: six stars starts a chase. Take out six cops to get away.",
  "Tip: loot is hidden around the city. Gold, watches, even car keys.",
  "Tip: feeling brave? Type WANTED.",
  "Tip: the phone's Stats app shows how much of the site you've completed.",
];

// Cheat codes: typed anywhere, each toggles a class on the site
const CHEATS: Record<string, string> = {
  RAIN: "Cheat activated: monsoon",
  NIGHT: "Cheat activated: midnight",
  BOSS: "Cheat activated: boss mode",
  GRAVITY: "Cheat activated: zero gravity",
  DISCO: "Cheat activated: disco",
};
// Money cheats: each one pays into an account
const PAYOUTS: Record<string, [keyof Accounts, number]> = {
  CASH: ["cash", 250000],
  BANK: ["bank", 1000000],
  STASH: ["stash", 100000],
};

export function useMotion() {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return motion;
}

type Props = { children: ReactNode; page?: boolean; motion: boolean };

// Set once the visitor presses Start; lives until the next full page load,
// so the loading screen shows on a reload but not on in-site navigation
let enteredThisLoad = false;

export default function ViceShell({ children, page, motion }: Props) {
  const [ready, setReady] = useState(false);
  const { lang, t } = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // null on the server, then the real answer once in the browser
  const phone = useSyncExternalStore<boolean | null>(
    noSubscribe,
    isPhone,
    () => null,
  );
  const onWorldReady = useCallback(() => setReady(true), []);
  const [sound, setSoundState] = useState(false);
  const [scrollStars, setStars] = useState(0);
  const [forcedWanted, setForcedWanted] = useState(false);
  const [wantedIntro, setWantedIntro] = useState(false);
  const stars = forcedWanted ? MAX_STARS : scrollStars;
  // Line of sight: "seen" while scrolling (white), "losing" just after
  // (flashing white), then "search" (red) once the visitor stops
  const [sight, setSight] = useState<"seen" | "losing" | "search">("search");
  const [loader, setLoader] = useState<
    "loading" | "ready" | "leaving" | "done"
  >("loading");
  const [progress, setProgress] = useState(0);
  const [tip, setTip] = useState(0);
  const [busted, setBusted] = useState(false);
  const [chase, setChase] = useState(false);
  const runFromCops = useCallback(() => {
    setWantedIntro(false);
    setChase(true);
  }, []);
  const [wheel, setWheel] = useState(false);
  const [toast, setToast] = useState("");
  const [cheats, setCheats] = useState<string[]>([]);

  const cheatsRef = useRef<string[]>([]);

  const say = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  };
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Every page opens at the top: no restored scroll from a reload or back
  useEffect(() => {
    history.scrollRestoration = "manual";
    if (!location.hash) scrollTo(0, 0);
  }, []);
  // The loading screen shows on every full load or refresh, never when
  // moving between pages inside the site
  useEffect(() => {
    // returning visitors who ticked "skip" go straight in, muted
    if (!enteredThisLoad && localStorage.getItem("vice-skip")) {
      enteredThisLoad = true;
      setSound(false);
    }
    if (enteredThisLoad) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoader("done");
      setSoundState(soundOn());
    }
  }, [page]);
  const started = useRef(0);
  const loaderRef = useRef<HTMLDivElement>(null);

  // Progress crawls toward 90% and completes once the scene and fonts are in
  useEffect(() => {
    if (loader !== "loading") return;
    if (!started.current) started.current = performance.now();
    const LOAD_MS = loadMs();
    let fontsReady = false;
    document.fonts.ready.then(() => (fontsReady = true));
    const id = setInterval(() => {
      // the bar fills over a fixed 3 seconds, then waits for the scene if needed
      const t = performance.now() - started.current;
      setProgress(Math.min((t / LOAD_MS) * 100, 99));
      const sceneDone = ready || !document.querySelector("canvas");
      if (fontsReady && sceneDone && t > LOAD_MS) {
        setProgress(100);
        setLoader("ready");
      }
    }, 60);
    const tips = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 3000);
    return () => [id, tips].forEach(clearInterval);
  }, [loader, ready]);

  // Hold the page still behind the loader
  useEffect(() => {
    document.documentElement.style.overflow = loader === "done" ? "" : "hidden";
  }, [loader]);

  const enter = async (withSound: boolean) => {
    enteredThisLoad = true;
    localStorage.setItem("vice-seen", "1");
    unlock("first");
    if (new Date().getHours() < 5) unlock("nightOwl");
    await setSound(withSound);
    setSoundState(withSound);
    sfx.boom();
    sfx.whoosh();
    scrollTo(0, 0);
    setLoader("leaving");
    const root = loaderRef.current;
    if (!motion || !root) return setLoader("done");

    // the camera dives into the centre panel while the others burst outward,
    // a neon wipe crosses (CSS), then the loader fades onto the intro
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const panels = gsap.utils.toArray<HTMLElement>(`.${s.panel}`, root);
    const tl = gsap.timeline({ onComplete: () => setLoader("done") });
    // safety net: a background tab pauses GSAP, so never leave the visitor stuck
    setTimeout(() => setLoader("done"), 2000);
    tl.to(root.querySelectorAll(`.${s.loaderBrand}, .${s.loaderStatus}`), {
      autoAlpha: 0,
      y: 40,
      duration: 0.35,
      ease: "power2.in",
    });
    panels.forEach((el, i) => {
      if (i === 0) {
        tl.to(
          el,
          { scale: 2.6, autoAlpha: 0, duration: 1, ease: "power3.in" },
          0,
        );
        return;
      }
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx;
      const dy = r.top + r.height / 2 - cy;
      tl.to(
        el,
        {
          x: dx * 1.4,
          y: dy * 1.4,
          rotation: gsap.utils.random(-18, 18),
          scale: 0.85,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power3.in",
        },
        0.05 + Math.hypot(dx, dy) / 6000,
      );
    });
    tl.to(root, { backgroundColor: "rgba(11,6,18,0)", duration: 0.4 }, 0.7);
  };

  // Keep the visitor's sound choice across pages (audio needs a gesture to resume)
  useEffect(() => {
    if (localStorage.getItem("vice-sound") !== "on" || soundOn()) return;
    const resume = () => setSound(true).then(() => setSoundState(true));
    addEventListener("pointerdown", resume, { once: true });
    return () => removeEventListener("pointerdown", resume);
  }, []);

  // UI sounds for every link and button
  useEffect(() => {
    let last: Element | null = null;
    const over = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.("a, button") ?? null;
      if (el && el !== last) sfx.hover();
      last = el;
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.("a, button")) sfx.click();
    };
    addEventListener("pointerover", over);
    addEventListener("click", click);
    return () => {
      removeEventListener("pointerover", over);
      removeEventListener("click", click);
    };
  }, []);

  useEffect(() => {
    let lose: ReturnType<typeof setTimeout>;
    let search: ReturnType<typeof setTimeout>;
    const seen = () => {
      setSight("seen");
      clearTimeout(lose);
      clearTimeout(search);
      lose = setTimeout(() => setSight("losing"), 300);
      search = setTimeout(() => setSight("search"), 2200);
    };
    addEventListener("scroll", seen, { passive: true });
    return () => {
      removeEventListener("scroll", seen);
      clearTimeout(lose);
      clearTimeout(search);
    };
  }, []);

  // Wanted level: one star per fifth of the page
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const level = max > 0 ? Math.round((scrollY / max) * MAX_STARS) : 0;
      setStars(level);
      // six stars: a chase, once per visit; lose it and you're busted
      if (
        level === MAX_STARS &&
        !page &&
        !sessionStorage.getItem("vice-busted")
      ) {
        sessionStorage.setItem("vice-busted", "1");
        sfx.whoosh();
        setChase(true);
      }
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [page]);

  // Life in the city: every minute or so something happens to your money
  useEffect(() => {
    if (loader !== "done") return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(
        () => {
          if (!document.hidden) cityEvent();
          next();
        },
        15000 + Math.random() * 15000,
      );
    };
    next();
    return () => clearTimeout(timer);
  }, [loader]);

  // Cheat codes: the last few letters typed outside a form field
  useEffect(() => {
    let typed = "";
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.("input, textarea, [contenteditable]"))
        return;
      if (e.key === "Escape") setBusted(false);
      if (!/^[a-z]$/i.test(e.key)) return;
      typed = (typed + e.key.toUpperCase()).slice(-7);
      if (typed.endsWith("WANTED")) {
        typed = "";
        countCheat();
        setForcedWanted(true);
        setWantedIntro(true);
        return;
      }
      const pay = Object.keys(PAYOUTS).find((c) => typed.endsWith(c));
      if (pay) {
        typed = "";
        sfx.cheat();
        const [account, amount] = PAYOUTS[pay];
        addMoney(account, amount);
        countCheat();
        track("cheat", { code: pay });
        say(`Cheat activated: +${money(amount)} ${account}`);
        return;
      }
      const code = Object.keys(CHEATS).find((c) => typed.endsWith(c));
      if (!code) return;
      typed = "";
      sfx.cheat();
      const on = cheatsRef.current;
      const active = !on.includes(code);
      cheatsRef.current = active ? [...on, code] : on.filter((c) => c !== code);
      setCheats(cheatsRef.current);
      if (active) countCheat();
      if (active) track("cheat", { code });
      say(active ? CHEATS[code] : `Cheat off: ${code.toLowerCase()}`);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  // Momentum scrolling (guide ch. 5), driven by GSAP's ticker so ScrollTrigger stays in sync
  useEffect(() => {
    if (!motion || loader !== "done") return;
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    // a new page starts at the top unless it links to a section
    if (!location.hash) lenis.scrollTo(0, { immediate: true, force: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [motion, loader]);

  const endChase = (escaped: boolean) => {
    setChase(false);
    setForcedWanted(false);
    if (escaped) {
      sfx.cheat();
      unlock("escaped");
      earn(25000);
      say("You lost the cops");
      return;
    }
    setBusted(true);
    addMoney("cash", -5000); // the fine
    unlock("busted");
    sfx.busted();
  };

  // Phone notifications on the home page, a little while into the visit
  useEffect(() => {
    if (page || loader !== "done") return;
    const ids = [
      setTimeout(
        () =>
          popup({
            kind: "notify",
            app: "Messages · Recruiter",
            text: "Loved the Eunx mission. Free for a call this week?",
          }),
        25000,
      ),
      setTimeout(
        () =>
          popup({
            kind: "notify",
            app: "Creek Bank",
            text: "Tip: open a mission to earn cash, then deposit it from the phone.",
          }),
        60000,
      ),
    ];
    return () => ids.forEach(clearTimeout);
  }, [page, loader]);

  const toggleSound = async () => {
    await setSound(!sound);
    setSoundState(!sound);
  };

  // Radio: switching stations also turns the sound on
  const [radioOpen, setRadioOpen] = useState(false);
  const [talk, setTalk] = useState<string | null>(null);
  const [cheatBook, setCheatBook] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  useEffect(() => {
    const open = (e: Event) => setTalk((e as CustomEvent<string>).detail);
    addEventListener("vice-talk", open);
    return () => removeEventListener("vice-talk", open);
  }, []);
  const setRadio = async (next: boolean) => {
    await setSound(next);
    setSoundState(next);
  };

  return (
    <div
      className={`${s.site} ${display.variable} ${script.variable} ${arabic.variable} ${lang === "ar" ? s.ar : ""} ${ready ? s.ready : ""} ${page ? s.pageMode : ""} ${cheats.map((c) => s[`cheat${c}`]).join(" ")}`}
    >
      <div className={s.world} aria-hidden="true">
        {phone === true && (
          <PaintedWorld motion={motion} page={page} onReady={onWorldReady} />
        )}
        {phone === false && (
          <ViceScene motion={motion} page={page} onReady={onWorldReady} />
        )}
      </div>

      {loader !== "done" && (
        <div
          ref={loaderRef}
          className={`${s.loader} ${loader === "leaving" ? s.leaving : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Loading"
        >
          <div className={s.loaderArt} aria-hidden="true">
            <Collage />
          </div>
          <div className={s.loaderBrand}>
            <p className={s.eyebrow}>A Dubai story</p>
            <p className={s.loaderName}>
              <span>Abdallah</span>
              <br />
              <span>Zaher</span>
            </p>
          </div>
          <div className={s.loaderStatus}>
            <p className={s.loaderTip} aria-live="polite">
              {TIPS[tip]}
            </p>
            {loader === "loading" ? (
              <div className={s.loaderBar}>
                <span className={s.spinner} aria-hidden="true" />
                <div className={s.track}>
                  <i style={{ width: `${progress}%` }} />
                </div>
                <b>{Math.round(progress)}%</b>
              </div>
            ) : (
              <div className={s.actions}>
                <button
                  className={s.primary}
                  autoFocus
                  onClick={() => enter(true)}
                >
                  Start
                </button>
                <button className={s.secondary} onClick={() => enter(false)}>
                  Start muted
                </button>
              </div>
            )}
            {loader !== "loading" && (
              <label className={s.skipNext}>
                <input
                  type="checkbox"
                  defaultChecked={false}
                  onChange={(e) =>
                    e.target.checked
                      ? localStorage.setItem("vice-skip", "1")
                      : localStorage.removeItem("vice-skip")
                  }
                />
                Skip this screen next time
              </label>
            )}
          </div>
        </div>
      )}

      <header className={s.nav}>
        <Link href="/" className={s.brand} aria-label="Abdallah Zaher home">
          <svg viewBox="-4 -4 138 72" aria-hidden="true">
            <defs>
              <linearGradient id="azSun" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4a54e1" />
                <stop offset="0.45" stopColor="#d63ad6" />
                <stop offset="0.75" stopColor="#ff6fa0" />
                <stop offset="1" stopColor="#ffbe5c" />
              </linearGradient>
              <linearGradient id="azEdge" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffc15e" />
                <stop offset="0.12" stopColor="#8a2bb8" />
                <stop offset="1" stopColor="#5b1a8c" />
              </linearGradient>
              <pattern
                id="azPalms"
                width="46"
                height="64"
                patternUnits="userSpaceOnUse"
              >
                <image href="/art/palms.svg" width="46" height="64" />
              </pattern>
            </defs>
            <g
              fillRule="evenodd"
              stroke="url(#azEdge)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            >
              <path d={LOGO_A} fill="url(#azSun)" paintOrder="stroke" />
              <path d={LOGO_Z} fill="url(#azSun)" paintOrder="stroke" />
              <path d={LOGO_A} fill="url(#azPalms)" stroke="none" />
              <path d={LOGO_Z} fill="url(#azPalms)" stroke="none" />
            </g>
          </svg>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/#missions">{t("Missions", "المهمات")}</Link>
          <Link href="/#story">{t("Story", "القصة")}</Link>
          <Link href="/projects">{t("Archive", "الأرشيف")}</Link>
          <Link href="/cv">{t("CV", "السيرة")}</Link>
          <button
            className={s.soundToggle}
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? "Mute sound" : "Turn sound on"}
          >
            <span className={sound ? s.eqOn : ""} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
          <button
            className={s.radio}
            onClick={() => setPhoneOpen(true)}
            aria-label="Open the phone"
            title="Phone"
          >
            <Smartphone size={16} />
          </button>
          <button
            className={s.radio}
            onClick={() => setCheatBook(true)}
            aria-label="Show cheat codes"
            title="Cheat codes"
          >
            <Gamepad2 size={16} />
          </button>
          <button
            className={`${s.radio} ${s.wheelButton}`}
            onClick={() => setWheel(true)}
            aria-label="Open the skills wheel"
            title="Skills wheel"
          >
            <Crosshair size={16} />
          </button>
          <button
            className={s.radio}
            onClick={() => setRadioOpen(true)}
            aria-label="Open the radio"
          >
            FM
          </button>
          <button
            className={s.radio}
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            aria-label={
              lang === "ar" ? "Switch to English" : "التبديل إلى العربية"
            }
            lang={lang === "ar" ? "en" : "ar"}
          >
            {lang === "ar" ? "EN" : "ع"}
          </button>
          <button className={s.navCta} onClick={() => openTalk()}>
            {t("Let’s talk", "تواصل")}
          </button>
        </nav>
      </header>

      <div className={s.hud} aria-hidden="true">
        <div className={`${s.stars} ${s[sight]}`}>
          {Array.from({ length: MAX_STARS }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" className={i < stars ? s.lit : ""}>
              <path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7L12 17.3 5.7 21.2l1.7-7L2 9.5l7.1-.6z" />
            </svg>
          ))}
        </div>
        <ul className={s.clues}>
          {CLUES.slice(0, stars).map(({ icon: Icon, label }) => (
            <li key={label} title={label}>
              <Icon size={16} strokeWidth={2.4} />
            </li>
          ))}
        </ul>
        <span>Wanted by your next team</span>
        {stars > 0 && (
          <p className={s.scanner} key={stars}>
            {SCANNER[stars - 1]}
          </p>
        )}
        <MoneyHud />
      </div>

      {cheats.includes("RAIN") && <div className={s.rain} aria-hidden="true" />}

      <p className={`${s.toast} ${toast ? s.toastOn : ""}`} role="status">
        {toast}
      </p>

      <GamePopups />
      <LocationTitle />
      {wheel && <SkillWheel close={() => setWheel(false)} />}
      {cheatBook && <CheatMenu close={() => setCheatBook(false)} />}
      {phoneOpen && <PhonePopup close={() => setPhoneOpen(false)} />}
      {wantedIntro && <WantedIntro done={runFromCops} />}
      {forcedWanted && !wantedIntro && (
        <div className={s.pursuit} aria-hidden="true" />
      )}
      {chase && <Chase done={endChase} />}
      <LootLayer />

      {talk !== null && <TalkForm about={talk} close={() => setTalk(null)} />}
      {radioOpen && (
        <RadioWheel
          on={sound}
          setOn={setRadio}
          close={() => setRadioOpen(false)}
        />
      )}

      {busted && (
        <div
          className={s.busted}
          role="dialog"
          aria-modal="true"
          aria-labelledby="busted-title"
        >
          <h2 id="busted-title">Busted</h2>
          <p className={s.fine}>Fine paid · −$5,000</p>
          <p>
            Six stars and the cops caught up. You scrolled through every
            mission, so you&apos;re clearly interested. Time to talk.
          </p>
          <div className={s.actions}>
            <button
              className={s.primary}
              autoFocus
              onClick={() => {
                setBusted(false);
                openTalk();
              }}
            >
              Let&apos;s talk <ArrowUpRight size={16} />
            </button>
            <button className={s.secondary} onClick={() => setBusted(false)}>
              Keep looking
            </button>
          </div>
        </div>
      )}

      <main dir={lang === "ar" ? "rtl" : undefined}>{children}</main>
    </div>
  );
}

const MAX_STARS = 6;

// Police scanner chatter, one line per wanted level
const SCANNER = [
  "Dispatch: suspect seen near Downtown, reading missions",
  "Unit 7: he's opened the Eunx file. Copy that.",
  "Dispatch: suspect heading for the Palm",
  "Air unit up. Suspect is checking the criminal record.",
  "All units: suspect approaching the phone. Do not let him call.",
  "Six stars. Roadblocks on every exit.",
];

// Clues the "police" pick up, one more per wanted star
const CLUES = [
  { icon: Fingerprint, label: "They have your prints" },
  { icon: User, label: "They know what you look like" },
  { icon: Cctv, label: "Caught on camera reading the missions" },
  { icon: Car, label: "Your ride has been spotted" },
  { icon: Shirt, label: "They know what you're wearing" },
  { icon: Users, label: "You're travelling with a crew" },
];

// Money counters: a white amount beside a round badge with a coloured ring
const ACCOUNTS = [
  { key: "stash", icon: Gem, color: "#c084fc", fill: 0.15 },
  { key: "cash", icon: Wallet, color: "#4ade80", fill: 0.3 },
  { key: "bank", icon: Landmark, color: "#5eead4", fill: 0.75 },
] as const;

function MoneyHud() {
  const w = useWallet();
  return (
    <ul className={s.money}>
      {ACCOUNTS.map(({ key, icon: Icon, color, fill }) => (
        <li key={key} style={{ ["--ring" as string]: color }}>
          <MoneyLine value={w[key]} />
          <i
            aria-label={key}
            style={{ ["--fill" as string]: `${fill * 360}deg` }}
          >
            <Icon size={15} strokeWidth={2.6} />
          </i>
        </li>
      ))}
    </ul>
  );
}

// An amount that counts to its new value, flashing green up or red down
function MoneyLine({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const [change, setChange] = useState<{ d: number; id: number } | null>(null);
  const prev = useRef(value);
  const born = useRef(0);
  useEffect(() => {
    born.current = performance.now();
  }, []);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    // the saved wallet arriving right after load is not a change
    if (from === value || performance.now() - born.current < 800) {
      setShown(value);
      return;
    }
    setChange({ d: value - from, id: Math.random() });
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setShown(from + (value - from) * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const done = setTimeout(() => setChange(null), 1600);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
      setShown(value);
    };
  }, [value]);
  const tone = change ? (change.d > 0 ? s.moneyUp : s.moneyDown) : "";
  return (
    <span className={s.moneyLine}>
      {change && (
        <em key={change.id} className={tone}>
          {change.d > 0 ? "+" : "−"}
          {money(Math.abs(change.d))}
        </em>
      )}
      <b key={`b${change?.id}`} className={tone}>
        {money(shown)}
      </b>
    </span>
  );
}

// Random city events: lucky finds, muggings and fines
const FINDS = [
  "Found cash in the back of a taxi",
  "A tourist dropped their wallet in JBR",
  "Won a bet on the camel race",
  "Freelance invoice finally paid",
  "Found a winning scratch card on the Metro",
  "Crypto pump. Sold at the top",
];
const ROBBERIES = [
  "Pickpocketed in the Gold Souk",
  "Mugged in a Deira back alley",
  "Scammed by a fake recruiter",
  "Lost a poker game on a yacht",
];
const FINES = [
  ["Speed camera on Sheikh Zayed Road", 1000],
  ["Parked in a disabled bay at the mall", 750],
  ["Unpaid Salik toll gates", 300],
  ["Jaywalking on JBR Walk", 400],
] as const;
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
function cityEvent() {
  const { cash } = getWallet();
  const r = Math.random();
  if (r < 0.5) {
    const amount = Math.round((200 + Math.random() * 4800) / 50) * 50;
    addMoney("cash", amount);
    sfx.click();
    popup({
      kind: "notify",
      app: "Lucky find",
      text: `${pick(FINDS)}: +${money(amount)}`,
    });
  } else if (r < 0.75 && cash > 0) {
    const cut = Math.round((cash * (0.1 + Math.random() * 0.25)) / 50) * 50;
    const amount = Math.min(cash, Math.max(100, cut));
    addMoney("cash", -amount);
    sfx.busted();
    popup({
      kind: "notify",
      app: "Robbed",
      text: `${pick(ROBBERIES)}: −${money(amount)}`,
    });
  } else {
    const [what, amount] = pick(FINES);
    addMoney(cash >= amount ? "cash" : "bank", -amount);
    sfx.whoosh();
    popup({
      kind: "notify",
      app: "Dubai Police",
      text: `${what}: −${money(amount)} fine`,
    });
  }
}

// The same phone, pulled out of the pocket from the HUD on any page
function PhonePopup({ close }: { close: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [close]);
  return (
    <div className={s.cheatBackdrop} onClick={close}>
      <div
        className={s.phonePopup}
        role="dialog"
        aria-modal="true"
        aria-label="Phone"
        onClick={(e) => e.stopPropagation()}
      >
        <button className={s.close} onClick={close} aria-label="Close phone">
          <X size={20} />
        </button>
        <PhoneScreen />
      </div>
    </div>
  );
}

// Contact as an in-game phone with apps that open inside it
export function ViceContact() {
  const { t } = useLang();
  return (
    <section className={s.contact} id="contact" aria-labelledby="contact-title">
      <div>
        <p className={s.eyebrow}>{t("Next chapter", "الفصل القادم")}</p>
        <h2 id="contact-title">
          {t("Let’s build", "لنبنِ")}{" "}
          <span className={s.gradient}>
            {t("something loud.", "شيئاً يُحدث ضجة.")}
          </span>
        </h2>
        <p className={s.copy}>
          © {new Date().getFullYear()} Abdallah Zaher <Cassette id="contact" />
        </p>
      </div>
      <PhoneScreen />
    </section>
  );
}
