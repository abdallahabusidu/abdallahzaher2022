import Head from "next/head";
import Link from "next/link";
import { Anton } from "next/font/google";
import { ArrowLeft, Download } from "lucide-react";
import { EXPERIENCE } from "../data/experience";
import { featuredWork } from "../data/featuredWork";
import s from "../styles/Vice.module.css";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--display",
});

// The CV as a police case file. "Download PDF" is the browser's own
// print-to-PDF; the print stylesheet keeps it to clean, ink-friendly pages.
export default function CV() {
  const stack = Array.from(new Set(featuredWork.flatMap((m) => m.stack))).slice(
    0,
    18,
  );
  return (
    <div className={`${s.cvPage} ${display.variable}`}>
      <Head>
        <title>Case file: Abdallah Zaher — CV</title>
        <meta
          name="description"
          content="CV of Abdallah Zaher, creative full-stack engineer in Dubai: experience, missions and stack."
        />
      </Head>
      <nav className={s.cvBar}>
        <Link href="/">
          <ArrowLeft size={15} /> Back to the city
        </Link>
        <button onClick={() => print()}>
          <Download size={15} /> Download PDF
        </button>
      </nav>

      <main className={s.cvFile}>
        <header className={s.cvHead}>
          <p className={s.cvStamp}>Confidential · DXB-PD</p>
          <p className={s.cvLabel}>Case file №&nbsp;2026-AZ</p>
          <h1>Abdallah Zaher</h1>
          <p className={s.cvRole}>Creative full-stack engineer · Dubai, UAE</p>
          <ul className={s.cvContact}>
            <li>
              <a href="mailto:abdallahabusidu@gmail.com">
                abdallahabusidu@gmail.com
              </a>
            </li>
            <li>
              <a href="tel:+971527759096">+971 52 775 9096</a>
            </li>
            <li>
              <a href="https://linkedin.com/in/abdallahabusidu">
                linkedin.com/in/abdallahabusidu
              </a>
            </li>
            <li>
              <a href="https://github.com/abdallahabusidu">
                github.com/abdallahabusidu
              </a>
            </li>
          </ul>
        </header>

        <section>
          <h2>Known associates · experience</h2>
          {EXPERIENCE.map((e) => (
            <article key={e.index} className={s.cvJob}>
              <p className={s.cvLabel}>
                Count {e.index} · {e.period} · {e.location}
              </p>
              <h3>
                {e.company} <span>— {e.role}</span>
              </h3>
              <ul>
                {e.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section>
          <h2>Evidence · selected missions</h2>
          {featuredWork.map((m) => (
            <article key={m.slug} className={s.cvJob}>
              <p className={s.cvLabel}>{m.category}</p>
              <h3>
                {m.title} <span>— {m.summary}</span>
              </h3>
              <p>{m.contribution}</p>
            </article>
          ))}
        </section>

        <section>
          <h2>Tools of the trade</h2>
          <p className={s.cvStack}>
            {stack.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </p>
        </section>
      </main>
    </div>
  );
}
