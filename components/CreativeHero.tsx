import Image from "next/image";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Code2,
  Smartphone,
  Triangle,
  Workflow,
  Pause,
  Play,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { featuredWork } from "../data/featuredWork";
import s from "../styles/CreativeHero.module.css";

// Three.js loads after the page and poster are visible (guide ch. 10)
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

gsap.registerPlugin(ScrollTrigger);

export default function CreativeHero() {
  const root = useRef<HTMLElement>(null);
  const entrance = useRef<gsap.core.Timeline | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(true);
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const markReady = useCallback(() => setReady(true), []);
  const hoveredWork = featuredWork.find((w) => w.slug === hovered);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting),
    );
    if (root.current) observer.observe(root.current);
    return () => {
      query.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (reduced || !root.current) return;
    const el = root.current;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
        entrance.current = intro;
        intro
          .fromTo(
            "[data-hero-line]",
            { yPercent: 110, rotate: 3 },
            {
              yPercent: 0,
              rotate: 0,
              duration: 1.05,
              stagger: 0.12,
              clearProps: "transform",
            },
            0.05,
          )
          .fromTo(
            "[data-hero-copy]",
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.1,
              clearProps: "all",
            },
            0.35,
          );
      }, el);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, [reduced]);

  useEffect(() => {
    entrance.current?.paused(paused || !inView);
  }, [paused, inView]);

  return (
    <section
      ref={root}
      className={`${s.hero} ${paused || reduced || !inView ? s.paused : ""}`}
      aria-labelledby="hero-title"
    >
      <div className={s.landscape} aria-hidden="true">
        <Image
          src="/art/hero-world.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          quality={85}
        />
      </div>
      <div className={s.atmosphere} aria-hidden="true" />
      <div className={s.particles} aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${8 + ((i * 47) % 88)}%`,
              top: `${15 + ((i * 31) % 73)}%`,
              animationDelay: `-${i * 0.7}s`,
              animationDuration: `${5 + (i % 4)}s`,
            }}
          />
        ))}
      </div>
      <div className={s.inner}>
        <div className={s.copy}>
          <div className={s.eyebrow} data-hero-copy>
            <span /> Abdallah Zaher AbuSidu
          </div>
          <h1 id="hero-title">
            <span className={s.line}>
              <span data-hero-line>Creative</span>
            </span>
            <span className={s.line}>
              <span data-hero-line>
                <span className={s.gradient}>Full-Stack</span> Developer
                <span className={s.period}>.</span>
              </span>
            </span>
          </h1>
          <p className={s.description} data-hero-copy>
            I build high-impact products that connect
            <br className={s.desktopBreak} /> engineering, design and creativity
            — from
            <br className={s.desktopBreak} /> scalable apps to immersive web
            experiences.
          </p>
          <div className={s.chips} data-hero-copy>
            <span>
              <Code2 /> React / Next.js
            </span>
            <span>
              <Smartphone /> React Native
            </span>
            <span>
              <Triangle /> Three.js
            </span>
            <span>
              <Workflow /> NestJS
            </span>
          </div>
          <div className={s.actions} data-hero-copy>
            <a href="#work" className={s.primary}>
              Explore my work <ArrowRight size={18} />
            </a>
            <a
              href="https://www.youtube.com/@CodewithPosidoon"
              target="_blank"
              rel="noopener noreferrer"
              className={s.secondary}
            >
              <Play size={13} fill="currentColor" /> Watch my work{" "}
              <ArrowUpRight size={15} />
            </a>
          </div>
          <div className={s.credentials} data-hero-copy>
            <div>
              <strong>
                5<span>+</span>
              </strong>
              <small>Years of experience</small>
            </div>
            <div>
              <strong>
                Web<span> / </span>Mobile
              </strong>
              <small>Products, built end to end</small>
            </div>
            <div>
              <strong>
                Dubai<span> ↗</span>
              </strong>
              <small>Building beyond borders</small>
            </div>
          </div>
        </div>
        <div className={`${s.scene} ${ready ? s.ready : ""}`}>
          <div className={s.sceneLabel} aria-hidden="true">
            {hoveredWork
              ? `${hoveredWork.title.toUpperCase()} · OPEN PROJECT`
              : "TAP A WORLD TO OPEN A PROJECT"}{" "}
            <span>↗</span>
          </div>
          <div className={s.poster} aria-hidden="true">
            <Image
              src="/art/hero-3d-poster.webp"
              alt=""
              fill
              priority
              sizes="(max-width:700px) 100vw, 60vw"
            />
          </div>
          <div className={s.canvas}>
            <HeroScene
              active={!paused && !reduced && inView}
              motion={!reduced}
              hovered={hovered}
              onHover={setHovered}
              onReady={markReady}
            />
          </div>
        </div>
      </div>
      <div className={s.heroBottom}>
        <span>
          <i /> AVAILABLE FOR SENIOR ROLES
        </span>
        <a href="#work">
          SCROLL TO DISCOVER <ArrowDown size={13} />
        </a>
        <button
          onClick={() => setPaused(!paused)}
          aria-pressed={paused}
          aria-label={paused ? "Play hero animation" : "Pause hero animation"}
          disabled={reduced}
        >
          {paused || reduced ? <Play size={12} /> : <Pause size={12} />}
          <span>
            {reduced
              ? "REDUCED MOTION"
              : paused
                ? "PLAY MOTION"
                : "PAUSE MOTION"}
          </span>
        </button>
      </div>
    </section>
  );
}
