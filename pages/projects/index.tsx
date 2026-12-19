import { useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Search, X } from "lucide-react";
import { ALL_PROJECTS } from "../../data/projectsData";
import { featuredWork } from "../../data/featuredWork";
import ViceShell, {
  ViceContact,
  useMotion,
} from "../../components/vice/ViceShell";
import s from "../../styles/Vice.module.css";

const categories = [
  "All",
  ...Array.from(new Set(ALL_PROJECTS.map((p) => p.category))),
];

const ACCENTS = {
  amber: "#ffbe5c",
  pink: "#ff6fa0",
  indigo: "#8b7bff",
  teal: "#4fd1c5",
};

// The archive as a side-quest log: category tabs, a search box and quest cards
export default function Projects() {
  const motion = useMotion();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const router = useRouter();
  // The skills wheel links here with ?q=<skill>. The skill is its own filter
  // (a removable chip), so the tabs and search keep working on top of it.
  const skill = typeof router.query.q === "string" ? router.query.q : "";
  const clearSkill = () =>
    router.replace("/projects", undefined, { shallow: true, scroll: false });
  const filtered = ALL_PROJECTS.filter(
    (p) =>
      (category === "All" || category === p.category) &&
      (!skill ||
        p.stack.some((t) => t.toLowerCase().includes(skill.toLowerCase()))) &&
      `${p.title} ${p.stack.join(" ")} ${p.result}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <ViceShell page motion={motion}>
      <Head>
        <title>Side quests — Abdallah Zaher</title>
        <meta
          name="description"
          content="Browse Abdallah Zaher's complete collection of web, mobile, AI and creative coding projects."
        />
        <meta property="og:title" content="Side quests — Abdallah Zaher" />
        <meta
          property="og:description"
          content="Web, mobile, AI and creative coding projects by Abdallah Zaher."
        />
      </Head>
      <section className={s.section} aria-labelledby="archive-title">
        <Link href="/#missions" className={s.missionLink}>
          <ArrowLeft size={15} /> Main missions
        </Link>
        <p className={s.eyebrow} style={{ marginTop: 32 }}>
          Products · Experiments · Explorations
        </p>
        <h1 id="archive-title" className={s.bigTitle}>
          Side quests
        </h1>
        <p className={s.questCount} aria-live="polite">
          <b>{filtered.length}</b> / {ALL_PROJECTS.length} side quests
          {category !== "All" && ` in ${category}`}
          {skill && ` using ${skill}`}
        </p>
        {skill && (
          <button className={s.skillChip} onClick={clearSkill}>
            Skill: {skill} <X size={14} aria-hidden="true" />
            <span className={s.srOnly}>Remove skill filter</span>
          </button>
        )}

        <div className={s.questTabs} role="group" aria-label="Category">
          {categories.map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <label className={s.questSearch}>
          <Search size={18} aria-hidden="true" />
          <input
            aria-label="Search projects"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a project, technology or keyword"
          />
        </label>

        <div className={s.quests}>
          {filtered.map((p) => {
            const featured = featuredWork.find((f) => f.title === p.title);
            const href = featured ? `/work/${featured.slug}` : p.href;
            return (
              <article
                key={p.index}
                className={s.quest}
                style={{ ["--accent" as string]: ACCENTS[p.accent] }}
              >
                <div className={s.questTop}>
                  <span className={s.eyebrow}>{p.category}</span>
                  <i aria-hidden="true">{p.index}</i>
                </div>
                <h2>{p.title}</h2>
                <p>{p.result}</p>
                <ul>
                  {p.stack.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {href ? (
                  <Link
                    href={href}
                    className={s.missionLink}
                    {...(featured
                      ? {}
                      : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    {featured ? "Main mission" : "Start quest"}{" "}
                    <ArrowUpRight size={15} />
                  </Link>
                ) : (
                  <span className={s.classified}>Classified</span>
                )}
              </article>
            );
          })}
        </div>

        {!filtered.length && (
          <div className={s.questEmpty}>
            <p>No quests match. Try another keyword or category.</p>
            <button
              className={s.secondary}
              onClick={() => {
                setQuery("");
                setCategory("All");
                if (skill) clearSkill();
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
      <ViceContact />
    </ViceShell>
  );
}
