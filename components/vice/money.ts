import { useSyncExternalStore } from "react";

// Play money for the game layer: cash, bank and stash, kept between visits
export type Wallet = { cash: number; bank: number; stash: number };

const KEY = "vice-wallet";
const START: Wallet = { cash: 2500, bank: 48000, stash: 0 };
let wallet = START;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    wallet = { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    // a corrupt save just starts fresh
  }
}

function save(next: Wallet) {
  wallet = next;
  localStorage.setItem(KEY, JSON.stringify(wallet));
  subs.forEach((f) => f());
}

export function addMoney(account: keyof Wallet, amount: number) {
  load();
  save({ ...wallet, [account]: Math.max(0, wallet[account] + amount) });
}

export function getWallet() {
  load();
  return wallet;
}

// Move all cash into the bank
export function depositCash() {
  load();
  save({ ...wallet, cash: 0, bank: wallet.bank + wallet.cash });
}

export function useWallet() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => {
      load();
      return wallet;
    },
    () => START,
  );
}

export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
