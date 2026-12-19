import Head from "next/head";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { GetStaticPaths, GetStaticProps } from "next";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { ALL_PROJECTS } from "../../data/projectsData";
import { featuredWork } from "../../data/featuredWork";
import ViceShell, {
  ViceContact,
  useMotion,
} from "../../components/vice/ViceShell";
import {
  ProductVisual,
  NearMissExplainer,
} from "../../components/ProjectShowcase";
import { projectStories } from "../../data/projectStories";
import { passMission } from "../../components/vice/progress";
import { openTalk } from "../../components/vice/Overlays";
import { money } from "../../components/vice/money";
import s from "../../styles/Neon.module.css";
import v from "../../styles/Vice.module.css";

// Missions with a bespoke product visual; the rest show their key art
const VISUALS = ["koapath", "douoon", "nearmiss", "ai-kids-club"];

export default function Work({ slug }: { slug: string }) {
  const motion = useMotion();
  const index = featuredWork.findIndex((p) => p.slug === slug);
  const m = featuredWork[index];
  const next = featuredWork[(index + 1) % featuredWork.length];
  const story = projectStories[slug];
  const isPrivate = ALL_PROJECTS.find((p) => p.title === m.title)?.isPrivate;
  const end = useRef<HTMLDivElement>(null);

  // reaching the end of the file passes the mission
  useEffect(() => {
    const el = end.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      passMission(m.slug, m.title, m.reward, featuredWork.length);
      io.disconnect();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [m]);

  const dossier: [string, string | undefined][] = [
    ["Type", m.kind === "Company" ? "Company mission" : "Product mission"],
    ["Role", m.role],
    ["Period", m.period],
    ["Platform", m.platform],
    ["Status", m.status],
    ["Reward", money(m.reward)],
  ];

  return (
    <ViceShell page motion={motion}>
      <div className={s.site} id="top">
        <Head>
          <title>{`${m.title} — Abdallah Zaher`}</title>
          <meta name="description" content={m.detail} />
          <meta property="og:title" content={`${m.title} — Abdallah Zaher`} />
          <meta property="og:description" content={m.detail} />
        </Head>
        <a className={s.skip} href="#overview">
          Skip to project overview
        </a>
        <main
          className={s.case}
          id="overview"
          style={{ ["--accent" as string]: m.color }}
        >
          <Link href="/#missions" className={s.backLink}>
            <ArrowLeft size={15} /> Selected work
          </Link>
          <div className={s.caseHeading}>
            <span className={s.label}>
              Mission {String(index + 1).padStart(2, "0")} · {m.category}
            </span>
            <h1>{m.title}</h1>
            <p className={s.caseLead}>{m.detail}</p>
            <div className={s.tags}>
              {m.stack.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>

          <dl className={v.dossier}>
            {dossier
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>

          <div
            className={s.productPreview}
            style={{ "--project-accent": m.color } as React.CSSProperties}
          >
            {VISUALS.includes(slug) ? (
              <ProductVisual slug={slug} />
            ) : (
              <img
                className={v.keyArt}
                src={m.image}
                srcSet={`${m.image.replace(".webp", "-m.webp")} 800w, ${m.image} 1800w`}
                sizes="100vw"
                alt=""
              />
            )}
          </div>

          <ul className={v.metrics}>
            {m.metrics.map((x) => (
              <li key={x.label}>
                <b>{x.value}</b>
                <span>{x.label}</span>
              </li>
            ))}
          </ul>

          <section className={v.brief} aria-label="Mission brief">
            {(
              [
                ["The situation", m.problem],
                ["The plan", m.approach],
                ["The result", m.outcome],
              ] as const
            ).map(([title, text], i) => (
              <article key={title}>
                <span>0{i + 1}</span>
                <h2>{title}</h2>
                <p>{text}</p>
              </article>
            ))}
          </section>

          {story && (
            <div className={s.caseStory}>
              <h2>{story.headline}</h2>
              <p>{story.description}</p>
            </div>
          )}
          {slug === "nearmiss" && <NearMissExplainer />}

          <section className={v.objectives} aria-labelledby="obj-title">
            <h2 id="obj-title">Mission objectives</h2>
            <ol>
              {m.phases.map((p) => (
                <li key={p.title}>
                  <i aria-hidden="true">
                    <Check size={16} strokeWidth={3} />
                  </i>
                  <b>{p.title}</b>
                  <span>{p.detail}</span>
                </li>
              ))}
            </ol>
          </section>

          <div className={s.caseColumns}>
            <div>
              <span className={s.label}>BEHIND THE PRODUCT</span>
              <h2>Engineering contribution</h2>
              <p>{m.contribution}</p>
            </div>
            <div>
              <span className={s.label}>THE EXPERIENCE</span>
              <h2>What it brings together</h2>
              <ul>
                {m.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
          {isPrivate && (
            <p className={s.privateNote}>
              This is a private project. Get in touch to discuss the engineering
              and product approach.
            </p>
          )}
          <div className={s.caseActions} ref={end}>
            {m.href && (
              <a
                href={m.href}
                target="_blank"
                rel="noopener noreferrer"
                className={s.button}
              >
                Visit {m.title} <ArrowUpRight size={16} />
              </a>
            )}
            <button
              className={s.secondaryButton}
              onClick={() => openTalk(m.title)}
            >
              Discuss this work <ArrowUpRight size={16} />
            </button>
          </div>
          <div className={s.nextProject}>
            <span>NEXT MISSION</span>
            <Link href={`/work/${next.slug}`}>{next.title} ↗</Link>
          </div>
        </main>
      </div>
      <ViceContact />
    </ViceShell>
  );
}
export const getStaticPaths: GetStaticPaths = async () => ({
  paths: featuredWork.map((p) => ({ params: { slug: p.slug } })),
  fallback: false,
});
export const getStaticProps: GetStaticProps = async ({ params }) => ({
  props: { slug: params?.slug },
});
