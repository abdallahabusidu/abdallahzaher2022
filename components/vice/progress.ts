import { useSyncExternalStore } from "react";
import { addMoney } from "./money";

// Game progress, saved between visits. Popups go to the HUD through onPopup.
export type Progress = {
  missions: string[];
  achievements: string[];
  collectibles: string[];
  loot: string[];
  lootRound: number;
  lootBack: number;
  cheats: number;
  earned: number;
  since: number;
};
export type Popup =
  | { kind: "passed"; title: string; reward: number }
  | { kind: "achievement"; title: string; detail: string }
  | { kind: "cash"; amount: number }
  | { kind: "notify"; app: string; text: string };

export const ACHIEVEMENTS = {
  first: ["First Day in the City", "Pressed Start"],
  reader: ["Case Closed", "Finished a mission file"],
  allMissions: ["Kingpin", "Passed every main mission"],
  radio: ["Radio Head", "Tuned to every station"],
  cheater: ["Hacker", "Used a cheat code"],
  busted: ["Rap Sheet", "Got busted"],
  escaped: ["Getaway Driver", "Lost a six-star chase"],
  collector: ["Treasure Hunter", "Found every hidden cassette"],
  nightOwl: ["Night Owl", "Visited after midnight"],
  map: ["Navigator", "Set a waypoint on the map"],
  phone: ["Always Online", "Opened an app on the phone"],
  skills: ["Loadout", "Picked a skill from the wheel"],
  contact: ["Made Contact", "Sent Abdallah a message"],
  looter: ["Big Score", "Found every piece of hidden loot"],
} as const;
export type AchievementId = keyof typeof ACHIEVEMENTS;
export const COLLECTIBLES = [
  "hero",
  "missions",
  "postcards",
  "story",
  "contact",
];

const KEY = "vice-progress";
const START: Progress = {
  missions: [],
  achievements: [],
  collectibles: [],
  loot: [],
  lootRound: 0,
  lootBack: 0,
  cheats: 0,
  earned: 0,
  since: 0,
};
let state = START;
let loaded = false;
const subs = new Set<() => void>();
const popupSubs = new Set<(p: Popup) => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    // a corrupt save starts fresh
  }
  if (!state.since) state = { ...state, since: Date.now() };
}
function save(next: Progress) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}
export const popup = (p: Popup) => popupSubs.forEach((f) => f(p));
export function onPopup(f: (p: Popup) => void) {
  popupSubs.add(f);
  return () => {
    popupSubs.delete(f);
  };
}

export function earn(amount: number) {
  load();
  addMoney("cash", amount);
  save({ ...state, earned: state.earned + amount });
  popup({ kind: "cash", amount });
}

export function unlock(id: AchievementId) {
  load();
  if (state.achievements.includes(id)) return;
  save({ ...state, achievements: [...state.achievements, id] });
  const [title, detail] = ACHIEVEMENTS[id];
  popup({ kind: "achievement", title, detail });
}

// Hidden loot around the site: each piece pays into the stash once
export const LOOT = {
  cash: { name: "Stack of cash", value: 10000, img: "/loot/cash.webp" },
  watch: { name: "Diamond watch", value: 25000, img: "/loot/watch.webp" },
  chain: { name: "Gold chain", value: 15000, img: "/loot/chain.webp" },
  keys: { name: "Supercar keys", value: 75000, img: "/loot/keys.webp" },
  gold: { name: "Gold bars", value: 50000, img: "/loot/gold.webp" },
  diamond: { name: "Pink diamond", value: 100000, img: "/loot/diamond.webp" },
} as const;
export type LootId = keyof typeof LOOT;
export function findLoot(id: LootId) {
  load();
  if (state.loot.includes(id)) return;
  const { name, value } = LOOT[id];
  addMoney("stash", value);
  save({ ...state, loot: [...state.loot, id], earned: state.earned + value });
  popup({
    kind: "notify",
    app: "Loot",
    text: `${name} · +$${value.toLocaleString("en-US")} to your stash (${state.loot.length}/${Object.keys(LOOT).length})`,
  });
  if (state.loot.length >= Object.keys(LOOT).length) {
    unlock("looter");
    // a new round drops in somewhere else a few minutes later
    save({ ...state, lootBack: Date.now() + 4 * 60 * 1000 });
  }
}

// Called every so often: brings the loot back once its timer is up
export function respawnLoot() {
  load();
  if (!state.lootBack || Date.now() < state.lootBack) return;
  save({ ...state, loot: [], lootBack: 0, lootRound: state.lootRound + 1 });
  popup({
    kind: "notify",
    app: "Loot",
    text: "Fresh loot just dropped somewhere in the city",
  });
}

// The real goal of the site: pays a big bonus the first time
export function madeContact() {
  load();
  const first = !state.achievements.includes("contact");
  if (first) {
    addMoney("bank", 100000);
    save({ ...state, earned: state.earned + 100000 });
  }
  unlock("contact");
  return first;
}

// Counts once per mission; pays into the bank
export function passMission(
  slug: string,
  title: string,
  reward: number,
  total: number,
) {
  load();
  if (state.missions.includes(slug)) return;
  addMoney("bank", reward);
  save({
    ...state,
    missions: [...state.missions, slug],
    earned: state.earned + reward,
  });
  popup({ kind: "passed", title, reward });
  unlock("reader");
  if (state.missions.length >= total) unlock("allMissions");
}

export function findCollectible(id: string) {
  load();
  if (state.collectibles.includes(id)) return;
  save({ ...state, collectibles: [...state.collectibles, id] });
  earn(1000);
  if (state.collectibles.length >= COLLECTIBLES.length) unlock("collector");
}

export function countCheat() {
  load();
  save({ ...state, cheats: state.cheats + 1 });
  unlock("cheater");
}

export function useProgress() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => {
      load();
      return state;
    },
    () => START,
  );
}
