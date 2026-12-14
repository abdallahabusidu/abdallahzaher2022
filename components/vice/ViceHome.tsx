import dynamic from "next/dynamic";
import Link from "next/link";
import { Anton } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowUpRight } from "lucide-react";
import { featuredWork } from "../../data/featuredWork";
import { EXPERIENCE } from "../../data/experience";
import s from "../../styles/Vice.module.css";

gsap.registerPlugin(ScrollTrigger);

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--display",
});

// WebGL loads after the page; the CSS sunset is the poster until then (guide ch. 10–12)
const ViceScene = dynamic(() => import("./ViceScene"), { ssr: false });

const EMAIL = "abdallahabusidu@gmail.com";
// The header logo's path: it becomes the keyhole the page opens through
const LOGO = "M2 31 22 4l19 27M12 21h20M32 5h28L38 30h25";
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

export default function ViceHome() {
  const root = useRef<HTMLDivElement>(null);
  const [motion, setMotion] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Momentum scrolling (guide ch. 5), driven by GSAP's ticker so ScrollTrigger stays in sync
  useEffect(() => {
    if (!motion) return;
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [motion]);

  useEffect(() => {
    if (!motion || !root.current) return;
    const ctx = gsap.context(() => {
      // 1. Opening shot: the AZ keyhole zooms until the sunset fills the screen
      gsap
        .timeline({
          scrollTrigger: {
            trigger: `.${s.opening}`,
            start: "top top",
            end: "+=80%",
            scrub: 1,
          },
        })
        .to(
          `.${s.keyhole}`,
          { scale: 36, svgOrigin: "500 500", ease: "power2.in" },
          0,
        )
        .to(
          `.${s.keyholeGlow}`,
          { scale: 36, svgOrigin: "500 500", opacity: 0, ease: "power2.in" },
          0,
        )
        .to(`.${s.mask}`, { opacity: 0, duration: 0.25 }, 0.75)
        .fromTo(
          `.${s.heroLine}`,
          { yPercent: 110 },
          { yPercent: 0, stagger: 0.08, duration: 0.4 },
          0.45,
        )
        .fromTo(
          `.${s.heroFade}`,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, stagger: 0.05, duration: 0.3 },
          0.6,
        )
        .to(`.${s.scrollCue}`, { opacity: 0, duration: 0.1 }, 0);

      // 2. Mission frames wipe open like trailer shots
      gsap.utils.toArray<HTMLElement>(`.${s.mission}`).forEach((el) => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              end: "top 30%",
              scrub: 1,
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

      // 4. Story rows rise in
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
    <div
      ref={root}
      className={`${s.site} ${display.variable} ${ready ? s.ready : ""}`}
    >
      <div className={s.world} aria-hidden="true">
        <ViceScene motion={motion} onReady={() => setReady(true)} />
      </div>

      <header className={s.nav}>
        <Link href="/" className={s.brand} aria-label="Abdallah Zaher home">
          <svg viewBox="0 0 66 36" aria-hidden="true">
            <path d={LOGO} fill="none" stroke="currentColor" strokeWidth="4" />
          </svg>
        </Link>
        <nav aria-label="Main navigation">
          <a href="#missions">Missions</a>
          <a href="#story">Story</a>
          <Link href="/projects">Archive</Link>
          <a className={s.navCta} href={`mailto:${EMAIL}`}>
            Let’s talk
          </a>
        </nav>
      </header>

      <main>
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
                    <path
                      d={LOGO}
                      transform="translate(236 356) scale(8)"
                      fill="none"
                      stroke="#000"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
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
              <g className={s.keyholeGlow}>
                <path
                  d={LOGO}
                  transform="translate(236 356) scale(8)"
                  fill="none"
                  stroke="#ff7a6b"
                  strokeWidth="0.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
            <p className={s.scrollCue} aria-hidden="true">
              Scroll to enter
            </p>

            <div className={s.hero}>
              <p className={`${s.eyebrow} ${s.heroFade}`}>
                Dubai · Creative full-stack engineer
              </p>
              <h1 id="hero-title" className={s.heroTitle}>
                <span className={s.lineMask}>
                  <span className={s.heroLine}>Abdallah</span>
                </span>
                <span className={s.lineMask}>
                  <span className={`${s.heroLine} ${s.gradient}`}>Zaher</span>
                </span>
              </h1>
              <p className={`${s.lede} ${s.heroFade}`}>
                I build web, mobile and AI products end to end, and I make them
                feel like something worth opening.
              </p>
              <div className={`${s.actions} ${s.heroFade}`}>
                <a href="#missions" className={s.primary}>
                  See the missions
                </a>
                <a href={`mailto:${EMAIL}`} className={s.secondary}>
                  Start a project <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
            {/* Without WebGL the portrait is a plain image (guide ch. 11) */}
            <img
              className={s.portraitFallback}
              src="/art/hero-portrait.webp"
              alt="Abdallah Zaher"
            />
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
            Missions
          </h2>
          {featuredWork.map((w, i) => (
            <article
              key={w.slug}
              className={`${s.mission} ${i % 2 ? s.flip : ""}`}
              style={{ ["--accent" as string]: w.color }}
            >
              <Link
                href={`/work/${w.slug}`}
                className={s.frame}
                aria-label={`Open ${w.title}`}
              >
                <img src={w.image} alt="" loading="lazy" />
                <span className={s.frameNo}>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </Link>
              <div className={s.missionCopy}>
                <p className={s.eyebrow}>{w.category}</p>
                <h3>{w.title}</h3>
                <p className={s.summary}>{w.summary}</p>
                <p className={s.detail}>{w.detail}</p>
                <ul>
                  {w.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Link href={`/work/${w.slug}`} className={s.missionLink}>
                  Open mission <ArrowUpRight size={16} />
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section id="story" className={s.section} aria-labelledby="story-title">
          <h2 id="story-title" className={s.bigTitle}>
            The story so far
          </h2>
          <ol className={s.story}>
            {EXPERIENCE.map((e) => (
              <li key={e.index + e.company} className={s.storyRow}>
                <span className={s.period}>{e.period}</span>
                <strong>{e.company}</strong>
                <span>{e.role}</span>
                <span className={s.place}>{e.location}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={s.contact} aria-labelledby="contact-title">
          <p className={s.eyebrow}>Next chapter</p>
          <h2 id="contact-title">
            Let’s build <span className={s.gradient}>something loud.</span>
          </h2>
          <a className={s.primary} href={`mailto:${EMAIL}`}>
            {EMAIL} <ArrowUpRight size={18} />
          </a>
          <div className={s.socials}>
            <a href="https://github.com/abdallahabusidu">GitHub</a>
            <a href="https://linkedin.com/in/abdallahabusidu">LinkedIn</a>
            <a href="https://www.youtube.com/@CodewithPosidoon">YouTube</a>
          </div>
          <p className={s.copy}>© {new Date().getFullYear()} Abdallah Zaher</p>
        </section>
      </main>
    </div>
  );
}
