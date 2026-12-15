import Router from "next/router";
import { useEffect, useRef, useState } from "react";
import s from "../styles/Transition.module.css";

const COVER_MS = 520; // how long the bars take to cover the screen

// Sunset bars sweep in when a route change starts, then sweep off once the
// new page is in. Same-page hash links never trigger it.
export default function PageTransition() {
  const [phase, setPhase] = useState<"in" | "out" | null>(null);
  const started = useRef(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const start = (url: string) => {
      if (url.split("#")[0] === Router.asPath.split("#")[0]) return;
      clearTimeout(timer);
      started.current = performance.now();
      setPhase("in");
    };
    const done = () => {
      if (!started.current) return;
      const wait = Math.max(
        0,
        COVER_MS - (performance.now() - started.current),
      );
      started.current = 0;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!location.hash) scrollTo(0, 0);
        setPhase("out");
        timer = setTimeout(() => setPhase(null), 700);
      }, wait);
    };
    Router.events.on("routeChangeStart", start);
    Router.events.on("routeChangeComplete", done);
    Router.events.on("routeChangeError", done);
    return () => {
      Router.events.off("routeChangeStart", start);
      Router.events.off("routeChangeComplete", done);
      Router.events.off("routeChangeError", done);
      clearTimeout(timer);
    };
  }, []);
  if (!phase) return null;
  return (
    <div className={`${s.wipe} ${s[phase]}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <b>
        <span className={s.spin} />
        Loading
      </b>
    </div>
  );
}
