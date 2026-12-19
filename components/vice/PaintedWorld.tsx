import { useEffect, useRef } from "react";
import s from "../../styles/Vice.module.css";

// The phone version of ViceScene: the same three paintings and the same
// scroll story (day, then night, then the boss), as plain stacked images.
// No WebGL, no three.js download, no per-pixel shader: the GPU just composites.
type Props = { motion: boolean; onReady: () => void; page?: boolean };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export default function PaintedWorld({ motion, onReady, page }: Props) {
  const night = useRef<HTMLImageElement>(null);
  const boss = useRef<HTMLImageElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const day = useRef<HTMLImageElement>(null);

  // the day painting may already be cached and decoded before hydration
  useEffect(() => {
    if (day.current?.complete) onReady();
  }, [onReady]);

  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      const vh = innerHeight;
      const mix = page ? 1 : clamp((scrollY - vh * 3) / vh);
      const cards = page ? null : document.getElementById("story");
      const bossMix = cards
        ? clamp((vh - cards.getBoundingClientRect().top) / (vh * 0.9))
        : 0;
      const zoom = 1.06 + clamp((scrollY - vh * 2.2) / vh) * 0.1;
      if (night.current) night.current.style.opacity = String(mix);
      if (boss.current) boss.current.style.opacity = String(bossMix);
      if (wrap.current) wrap.current.style.scale = String(zoom);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [page]);

  return (
    <div
      ref={wrap}
      className={`${s.painted} ${motion ? s.paintedDrift : ""}`}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={day} src="/art/key-hero-m.webp" alt="" onLoad={onReady} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={night}
        src="/art/key-night-m.webp"
        alt=""
        style={{ opacity: 0 }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={boss}
        src="/art/key-boss-m.webp"
        alt=""
        style={{ opacity: 0 }}
      />
    </div>
  );
}
