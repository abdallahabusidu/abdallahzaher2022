import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { featuredWork } from "../../data/featuredWork";
import { EXPERIENCE } from "../../data/experience";
import ViceShell, { EMAIL, ViceContact, useMotion } from "./ViceShell";
import { track } from "@vercel/analytics";
import { sfx } from "./sound";
import { POSTCARDS } from "./Collage";
import { useLang } from "./lang";
import { MISSIONS_AR, POSTCARDS_AR, ROLES_AR } from "../../data/ar";
import { CityMap, PauseMenu } from "./Overlays";
import { Cassette } from "./Hud";
import s from "../../styles/Vice.module.css";

const STACK = [
  "React",
  "Next.js",
  "React Native",
  "Three.js",
  "GLSL",
  "NestJS",
  "Supabase",
  "Python",
  "TypeScript",
  "Expo",
  "FastAPI",
  "Postgres",
];

// Player stats shown in the hero HUD, out of 1

const STATS: [string, number][] = [
  ["Frontend", 0.95],
  ["Mobile", 0.85],
  ["Backend", 0.8],
  ["AI", 0.75],
  ["Shipping", 1],
];

// Company logos for the criminal record; the rest get a monogram
const LOGOS: Record<string, string> = {
  Eunx: "/logos/eunx.webp",
  Intella: "/logos/intella.webp",
  BashSquare: "/logos/bash.webp",
  StoryMe: "/logos/storyme.webp",
  "Smartella / LearnCity": "/logos/smartella.webp",
};
const initials = (name: string) =>
  name
    .split(/[\s/]+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

export default function ViceHome() {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotion();
  const { lang, t } = useLang();
  const ar = lang === "ar";
  const [script, setScript] = useState("Dubai");
  const scene = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState<(typeof featuredWork)[number] | null>(
    null,
  );
  const [mapOpen, setMapOpen] = useState(false);
  const closePause = useCallback(() => setPaused(null), []);
  const closeMap = useCallback(() => setMapOpen(false), []);

  // Mouse parallax: each layer of the skyline scene drifts by its own depth
  useEffect(() => {
    if (!motion) return;
    const move = (e: PointerEvent) => {
      scene.current?.style.setProperty(
        "--mx",
        `${e.clientX / innerWidth - 0.5}`,
      );
      scene.current?.style.setProperty(
        "--my",
        `${e.clientY / innerHeight - 0.5}`,
      );
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [motion]);

  useEffect(() => {
    if (!motion || !root.current) return;
    const ctx = gsap.context(() => {
      // 1. Opening shot: the camera flies into the stem of the I in ABUSIDU
      // (495 480 is the centre of that stem in viewBox units, measured in the
      // browser). Chrome drops SVG masks scaled past ~40x, so stop at 30x and
      // dissolve the mask while the stem fills most of the screen.
      let whooshed = false;
      gsap
        .timeline({
          scrollTrigger: {
            trigger: `.${s.opening}`,
            start: "top top",
            end: "+=220%",
            scrub: 1.5,
            onUpdate: (self) => {
              if (self.progress > 0.03 && !whooshed) sfx.whoosh();
              whooshed = self.progress > 0.01;
            },
          },
        })
        .to(
          `.${s.keyhole}`,
          { scale: 30, svgOrigin: "629 500", ease: "power3.in" },
          0,
        )
        .to(
          `.${s.introSmall}, .${s.neonWord}`,
          { opacity: 0, duration: 0.15 },
          0,
        )
        .to(`.${s.mask}`, { opacity: 0, duration: 0.25 }, 0.4)
        .fromTo(
          `.${s.skyline}`,
          { yPercent: 8, scale: 1.08 },
          { yPercent: 0, scale: 1, duration: 0.5 },
          0.5,
        )
        .fromTo(
          `.${s.heroLine}`,
          { yPercent: 160 },
          { yPercent: 0, stagger: 0.08, duration: 0.45, ease: "power2.out" },
          0.45,
        )
        .fromTo(
          `.${s.heroFade}`,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, stagger: 0.05, duration: 0.3 },
          0.6,
        )
        .to(`.${s.scrollCue}`, { opacity: 0, duration: 0.1 }, 0);

      // 2. Mission frames wipe open like trailer shots, then the mission is passed
      gsap.utils.toArray<HTMLElement>(`.${s.mission}`).forEach((el) => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              end: "top 30%",
              scrub: 1.5,
            },
          })
          .fromTo(
            el.querySelector(`.${s.frame}`),
            { clipPath: "inset(30% 45% 30% 45%)" },
            { clipPath: "inset(0% 0% 0% 0%)" },
            0,
          )
          .fromTo(el.querySelector("img"), { scale: 1.35 }, { scale: 1 }, 0)
          .fromTo(
            el.querySelector(`.${s.missionCopy}`),
            { x: 80, opacity: 0 },
            { x: 0, opacity: 1 },
            0.2,
          );
        ScrollTrigger.create({
          trigger: el,
          start: "top 30%",
          once: true,
          onEnter: () => {
            el.classList.add(s.isPassed);
            sfx.passed();
          },
        });
      });

      // 3. Big section titles drift across as you pass
      gsap.utils.toArray<HTMLElement>(`.${s.bigTitle}`).forEach((el) => {
        gsap.fromTo(
          el,
          { xPercent: 10 },
          {
            xPercent: -10,
            ease: "none",
            scrollTrigger: { trigger: el, scrub: true },
          },
        );
      });

      // 4. Postcards are dealt onto the table
      gsap.utils.toArray<HTMLElement>(`.${s.postcard}`).forEach((el, i) => {
        gsap.from(el, {
          y: 160,
          rotate: i % 2 ? 14 : -14,
          opacity: 0,
          duration: 1.1,
          ease: "back.out(1.4)",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      // 5. Story rows rise in
      gsap.utils.toArray<HTMLElement>(`.${s.storyRow}`).forEach((el) => {
        gsap.from(el, {
          y: 50,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 92%" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [motion]);

  return (
    <ViceShell motion={motion}>
      <div ref={root}>
        <section className={s.opening} aria-labelledby="hero-title">
          <div className={s.pin}>
            <svg
              className={s.mask}
              viewBox="0 0 1000 1000"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                <mask id="keyhole">
                  <rect
                    x="-9000"
                    y="-9000"
                    width="19000"
                    height="19000"
                    fill="#fff"
                  />
                  <g className={s.keyhole}>
                    <text x="500" y="606" className={s.introWord}>
                      ABUSIDU
                    </text>
                  </g>
                </mask>
              </defs>
              <rect
                x="-9000"
                y="-9000"
                width="19000"
                height="19000"
                fill="#0b0612"
                mask="url(#keyhole)"
              />
              <text
                x="500"
                y="215"
                className={s.neonWord}
                onAnimationIteration={() =>
                  setScript((w) => (w === "Dubai" ? "Saudi" : "Dubai"))
                }
              >
                {script}
              </text>
              <text x="500" y="340" className={s.introSmall}>
                Abdallah
              </text>
              <text x="500" y="690" className={s.introSmall}>
                Creative full-stack engineer · Dubai
              </text>
            </svg>
            <p className={s.scrollCue} aria-hidden="true">
              Scroll to enter
            </p>

            {/* Layered skyline: sky, then the headline, then the towers in
                front, so the words rise from behind Burj Khalifa and Burj Al Arab */}
            <div className={s.skyScene} ref={scene}>
              <div className={s.skyBack} aria-hidden="true">
                <i className={s.skySun} />
              </div>
              <h1 id="hero-title" className={s.skyWord}>
                <span className={s.heroLine}>{t("Built", "نبنيها")}</span>{" "}
                <span className={s.heroLine}>{t("to ship", "ونُطلقها")}</span>
              </h1>
              <img
                className={s.skyline}
                src="/art/skyline.webp"
                srcSet="/art/skyline-m.webp 1280w, /art/skyline.webp 2400w"
                sizes="100vw"
                alt="Painted Dubai skyline with Burj Khalifa and Burj Al Arab"
              />
            </div>

            <div className={s.hero}>
              <p className={`${s.eyebrow} ${s.heroFade}`}>
                {t(
                  "Abdallah Zaher · Creative full-stack engineer · Dubai",
                  "عبدالله زاهر · مهندس برمجيات متكامل ومبدع · دبي",
                )}
              </p>
              <p className={`${s.lede} ${s.heroFade}`}>
                {t(
                  "I build web, mobile and AI products end to end, and I make them feel like something worth opening.",
                  "أبني منتجات الويب والموبايل والذكاء الاصطناعي من البداية للنهاية، وأجعلها تستحق أن تُفتح.",
                )}
              </p>
              <div className={`${s.actions} ${s.heroFade}`}>
                <a href="#missions" className={s.primary}>
                  {t("See the missions", "شاهد المهمات")}
                </a>
                <a href={`mailto:${EMAIL}`} className={s.secondary}>
                  {t("Start a project", "ابدأ مشروعاً")}{" "}
                  <ArrowUpRight size={16} />
                </a>
                <Link href="/cv" className={s.secondary}>
                  {t("Read my CV", "اقرأ سيرتي الذاتية")}{" "}
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>

            {/* Game HUD: minimap and player stats, cutscene subtitle */}
            <div className={`${s.heroHud} ${s.heroFade}`}>
              <button
                className={s.radar}
                onClick={() => setMapOpen(true)}
                aria-label="Open the missions map"
              >
                <i className={s.sweep} aria-hidden="true" />
                <i className={s.blip} aria-hidden="true" />
                <b aria-hidden="true">▲</b>
              </button>
              <ul className={s.stats} aria-hidden="true">
                {STATS.map(([label, value]) => (
                  <li key={label}>
                    <span>{label}</span>
                    <i style={{ ["--v" as string]: value }} />
                  </li>
                ))}
              </ul>
            </div>
            <p className={`${s.subtitle} ${s.heroFade}`}>
              <b>{t("Abdallah:", "عبدالله:")}</b>{" "}
              {t(
                "Bring me the big idea. I'll build it and ship it.",
                "أحضر لي الفكرة الكبيرة. سأبنيها وأُطلقها.",
              )}{" "}
              <Cassette id="hero" />
            </p>
          </div>
        </section>

        <div className={s.marquee} aria-label="Tech stack">
          <div>
            {[...STACK, ...STACK].map((t, i) => (
              <span key={i} aria-hidden={i >= STACK.length}>
                {t} <i>✦</i>
              </span>
            ))}
          </div>
        </div>

        <section
          id="missions"
          className={s.section}
          aria-labelledby="missions-title"
        >
          <h2 id="missions-title" className={s.bigTitle}>
            {t("Missions", "المهمات")} <Cassette id="missions" />
          </h2>
          {featuredWork.map((w, i) => {
            const c = (ar && MISSIONS_AR[w.slug]) || w;
            return (
              <Fragment key={w.slug}>
                <article
                  id={`mission-${w.slug}`}
                  className={`${s.mission} ${i % 2 ? s.flip : ""}`}
                  style={{ ["--accent" as string]: w.color }}
                >
                  <Link
                    href={`/work/${w.slug}`}
                    className={s.frame}
                    aria-label={`Open ${w.title}`}
                  >
                    <img
                      src={w.image}
                      srcSet={`${w.image.replace(".webp", "-m.webp")} 800w, ${w.image} 1800w`}
                      sizes="(max-width: 768px) 90vw, 40vw"
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    <span className={s.frameNo}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </Link>
                  <div className={s.missionCopy}>
                    <p className={s.eyebrow}>
                      {t("Mission", "المهمة")} {String(i + 1).padStart(2, "0")}{" "}
                      · {c.category}
                    </p>
                    <h3>{w.title}</h3>
                    <p className={s.summary}>{c.summary}</p>
                    <p className={s.detail}>{c.detail}</p>
                    <ul>
                      {c.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <Link
                      href={`/work/${w.slug}`}
                      className={s.missionLink}
                      onClick={(e) => {
                        // a plain click pauses the game; new-tab clicks still open the page
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        track("mission_open", { slug: w.slug });
                        setPaused(w);
                      }}
                    >
                      {t("Open mission", "افتح المهمة")}{" "}
                      <ArrowUpRight size={16} />
                    </Link>
                    <div className={s.passed} aria-hidden="true">
                      <b>{t("Mission passed", "المهمة نجحت")}</b>
                      <span>
                        {t("Shipped to real users", "وصلت لمستخدمين حقيقيين")}
                      </span>
                    </div>
                  </div>
                </article>
              </Fragment>
            );
          })}
        </section>

        <section
          id="postcards"
          className={s.section}
          aria-labelledby="postcards-title"
        >
          <h2 id="postcards-title" className={s.bigTitle}>
            {t("Many faces of Zaher", "وجوه زاهر")} <Cassette id="postcards" />
          </h2>
          <div className={s.postcards}>
            {POSTCARDS.map((p, i) => (
              <figure
                key={p.src}
                className={s.postcard}
                style={{ ["--tilt" as string]: `${p.tilt}deg` }}
              >
                <img src={p.src} alt={p.alt} loading="lazy" />
                <figcaption>
                  <b>{(ar && POSTCARDS_AR[i]?.[0]) || p.title}</b>
                  <span>{(ar && POSTCARDS_AR[i]?.[1]) || p.text}</span>
                </figcaption>
                <i aria-hidden="true">{String(i + 1).padStart(2, "0")}</i>
              </figure>
            ))}
          </div>
        </section>

        <section id="story" className={s.section} aria-labelledby="story-title">
          <h2 id="story-title" className={s.bigTitle}>
            {t("The rap sheet", "صحيفة السوابق")} <Cassette id="story" />
          </h2>
          <div className={s.rapSheet}>
            <figure className={s.mugshot}>
              <img
                src="/art/key-mugshot.webp"
                alt="Painted booking photo of Abdallah, smirking"
                loading="lazy"
              />
              <figcaption>
                <b dir="ltr">Zaher, A.</b>
                <span>{t("DXB · Most wanted", "دبي · مطلوب")}</span>
              </figcaption>
            </figure>
            <div className={s.file}>
              <p className={s.fileHead}>
                {t(
                  `Criminal record · ${EXPERIENCE.length} counts of shipping`,
                  `السجل الجنائي · ${EXPERIENCE.length} تهم إطلاق`,
                )}
              </p>
              <ol className={s.story}>
                {EXPERIENCE.map((e, i) => (
                  <li key={e.index + e.company} className={s.storyRow}>
                    <span className={s.evidence} aria-hidden="true">
                      <span className={s.logoCard}>
                        {LOGOS[e.company] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={LOGOS[e.company]} alt="" />
                        ) : (
                          <b>{initials(e.company)}</b>
                        )}
                      </span>
                      <span className={s.count}>
                        {t("Count", "التهمة")} {String(i + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <strong>{e.company}</strong>
                    <span>
                      {t("Charged with:", "التهمة:")}{" "}
                      <em>{(ar && ROLES_AR[e.index]?.[0]) || e.role}</em>
                    </span>
                    <span className={s.place}>
                      {e.period} ·{" "}
                      {(ar && ROLES_AR[e.index]?.[1]) || e.location}
                    </span>
                    <span className={s.stamp} aria-hidden="true">
                      {t("Guilty", "مُدان")}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <ViceContact />
      </div>
      {paused && <PauseMenu work={paused} close={closePause} />}
      {mapOpen && <CityMap close={closeMap} />}
    </ViceShell>
  );
}
