import { useSyncExternalStore } from "react";

// English / Arabic, remembered in this browser. Copy lives inline as
// t("English", "عربي") pairs; mission and job copy lives in data/ar.ts.
export type Lang = "en" | "ar";
const KEY = "vice-lang";
const subs = new Set<() => void>();

const read = (): Lang =>
  typeof localStorage !== "undefined" && localStorage.getItem(KEY) === "ar"
    ? "ar"
    : "en";

export function setLang(next: Lang) {
  localStorage.setItem(KEY, next);
  document.documentElement.lang = next;
  subs.forEach((f) => f());
}

export function useLang() {
  const lang = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    read,
    () => "en" as Lang,
  );
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  return { lang, t };
}
