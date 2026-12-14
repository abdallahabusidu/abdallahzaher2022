import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { featuredWork } from "../../data/featuredWork";
import { EXPERIENCE } from "../../data/experience";
import ViceShell, { EMAIL, ViceContact, useMotion } from "./ViceShell";
import { sfx } from "./sound";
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

// Painted key art of Abdallah, generated from his own photos
const POSTCARDS = [
  {
    src: "/art/key-talk.webp",
    alt: "Painting of Abdallah laughing and explaining an idea over coffee at a beach cafe",
    title: "Straight talk",
    text: "No jargon. You hear what's built, why, and when.",
    tilt: -3,
  },
  {
    src: "/art/key-mask.webp",
    alt: "Painting of Abdallah pulling off a pink ski mask, carrying a bag of glowing USB drives",
    title: "The heist",
    text: "Getting your data out of legacy systems, clean.",
    tilt: 2,
  },
  {
    src: "/art/key-drive.webp",
    alt: "Painting of Abdallah driving a white convertible along a coastal road at sunset",
    title: "Always moving",
    text: "From brief to shipped build without losing speed.",
    tilt: -2,
  },
  {
    src: "/art/key-chase.webp",
    alt: "Painting of Abdallah running from a swarm of bug-shaped drones with his laptop",
    title: "Bug hunt",
    text: "They run. He codes faster.",
    tilt: 3,
  },
  {
    src: "/art/key-shisha.webp",
    alt: "Painting of Abdallah at a shisha lounge blowing smoke shaped like code brackets",
    title: "Off the clock",
    text: "Best ideas show up between two brackets.",
    tilt: -4,
  },
  {
    src: "/art/key-wink.webp",
    alt: "Painting of Abdallah winking on a flamingo pool float aboard a yacht",
    title: "Weekend mode",
    text: "Ships on Friday, still answers on Saturday.",
    tilt: 2,
  },
  {
    src: "/art/key-phone.webp",
    alt: "Painting of Abdallah on the phone, leaning on a palm tree at dusk",
    title: "Always reachable",
    text: "Clients talk to the engineer who builds the thing.",
    tilt: -2,
  },
  {
    src: "/art/key-boat.webp",
    alt: "Painting of Abdallah smiling at the wheel of a speedboat past Dubai Marina at night",
    title: "Full throttle",
    text: "Web, mobile and AI, end to end.",
    tilt: 3,
  },
  {
    src: "/art/key-code.webp",
    alt: "Painting of Abdallah coding on a laptop on a rooftop at night",
    title: "After dark",
    text: "Deep work while the city lights up.",
    tilt: -3,
  },
];

type Card = (typeof POSTCARDS)[number];

// A small hand of painted cards dealt between sections
function Postcards({ cards, id }: { cards: Card[]; id?: string }) {
  return (
    <div id={id} className={s.postcards}>
      {cards.map((p) => (
        <figure
          key={p.src}
          className={s.postcard}
          style={{ ["--tilt" as string]: `${p.tilt}deg` }}
        >
          <img src={p.src} alt={p.alt} loading="lazy" />
          <figcaption>
            <b>{p.title}</b>
            <span>{p.text}</span>
          </figcaption>
          <i aria-hidden="true">
            {String(POSTCARDS.indexOf(p) + 1).padStart(2, "0")}
          </i>
        </figure>
      ))}
    </div>
  );
}

export default function ViceHome() {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotion();
  const [script, setScript] = useState("Dubai");

  useEffect(() => {
    if (!motion || !root.current) return;
    const ctx = gsap.context(() => {
      // 1. Opening shot: the camera flies into the left stem of the H in ZAHER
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
          { scale: 30, svgOrigin: "495 480", ease: "power3.in" },
          0,
        )
        .to(
          `.${s.introSmall}, .${s.neonWord}`,
          { opacity: 0, duration: 0.15 },
          0,
        )
        .to(`.${s.mask}`, { opacity: 0, duration: 0.3 }, 0.55)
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
                    <text x="520" y="606" className={s.introWord}>
                      ZAHER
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

        <Postcards cards={POSTCARDS.slice(0, 2)} />

        <section
          id="missions"
          className={s.section}
          aria-labelledby="missions-title"
        >
          <h2 id="missions-title" className={s.bigTitle}>
            Missions
          </h2>
          {featuredWork.map((w, i) => (
            <Fragment key={w.slug}>
              <article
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
                  <p className={s.eyebrow}>
                    Mission {String(i + 1).padStart(2, "0")} · {w.category}
                  </p>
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
                  <div className={s.passed} aria-hidden="true">
                    <b>Mission passed</b>
                    <span>Shipped to real users</span>
                  </div>
                </div>
              </article>
              {i < 3 && <Postcards cards={POSTCARDS.slice(2 + i, 3 + i)} />}
            </Fragment>
          ))}
        </section>

        <Postcards cards={POSTCARDS.slice(5, 7)} id="postcards" />

        <section id="story" className={s.section} aria-labelledby="story-title">
          <h2 id="story-title" className={s.bigTitle}>
            The rap sheet
          </h2>
          <div className={s.rapSheet}>
            <figure className={s.mugshot}>
              <img
                src="/art/key-mugshot.webp"
                alt="Painted booking photo of Abdallah, smirking"
                loading="lazy"
              />
              <figcaption>
                <b>Zaher, A.</b>
                <span>DXB · Most wanted</span>
              </figcaption>
            </figure>
            <div className={s.file}>
              <p className={s.fileHead}>
                Criminal record · {EXPERIENCE.length} counts of shipping
              </p>
              <ol className={s.story}>
                {EXPERIENCE.map((e, i) => (
                  <li key={e.index + e.company} className={s.storyRow}>
                    <span className={s.count}>
                      Count {String(i + 1).padStart(2, "0")}
                    </span>
                    <strong>{e.company}</strong>
                    <span>
                      Charged with: <em>{e.role}</em>
                    </span>
                    <span className={s.place}>
                      {e.period} · {e.location}
                    </span>
                    <span className={s.stamp} aria-hidden="true">
                      Guilty
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <Postcards cards={POSTCARDS.slice(7)} />

        <ViceContact />
      </div>
    </ViceShell>
  );
}
