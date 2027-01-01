import { useCallback, useSyncExternalStore } from "react";
import { initialState, reduce, SPAN, WALK, wordFlags } from "./state";
import type { ReciteAction, ReciteState } from "./state";

let state: ReciteState = initialState;
const listeners = new Set<() => void>();
const wordListeners = new Map<number, Set<() => void>>();

function notifyWords(words: Iterable<number>) {
  for (const g of new Set(words)) {
    for (const listener of [...(wordListeners.get(g) ?? [])]) listener();
  }
}

function affectedWords(before: ReciteState, after: ReciteState, action: ReciteAction): Set<number> | null {
  const words = new Set<number>();
  const addRange = (from: number, to: number) => {
    for (let g = Math.min(from, to); g <= Math.max(from, to); g++) words.add(g);
  };
  switch (action.type) {
    case "start":
    case "hide":
      return null;
    case "locked": {
      if (before.current === after.current || after.current === undefined) return words;
      if (before.current !== undefined) words.add(before.current);
      if (before.current === undefined && action.from !== undefined && Math.abs(after.current - action.from) <= SPAN) addRange(action.from, after.current);
      else if (before.ahead) addRange(before.ahead[0], after.current);
      else if (before.current !== undefined && Math.abs(after.current - before.current) <= WALK) addRange(before.current, after.current);
      else words.add(after.current);
      return words;
    }
    case "stopped":
    case "fail":
      if (before.current !== undefined) words.add(before.current);
      return words;
    case "checker":
      words.add(action.g);
      return words;
    case "dispute": {
      const g = before.mistakes.get(action.id)?.g;
      if (g !== undefined) words.add(g);
      return words;
    }
    case "drop":
      for (const mistake of before.mistakes.values()) if (mistake.sessionId === action.sessionId) words.add(mistake.g);
      return words;
    case "hint":
      for (const g of after.hints) if (!before.hints.has(g)) words.add(g);
      return words;
    case "reveal":
      if (before.reveal !== undefined) words.add(before.reveal);
      if (after.reveal !== undefined) words.add(after.reveal);
      return words;
    case "point":
      if (before.pointed !== undefined) words.add(before.pointed);
      if (after.pointed !== undefined) words.add(after.pointed);
      return words;
    default:
      return words;
  }
}

export const reciteStore = {
  get: () => state,
  dispatch(a: ReciteAction) {
    const previous = state;
    const next = reduce(state, a);
    if (next === state) return;
    state = next;
    for (const l of listeners) l();
    const affected = affectedWords(previous, next, a);
    if (affected === null) {
      for (const bucket of wordListeners.values()) for (const listener of [...bucket]) listener();
    } else notifyWords(affected);
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  subscribeWord(g: number, l: () => void) {
    const bucket = wordListeners.get(g) ?? new Set<() => void>();
    bucket.add(l);
    wordListeners.set(g, bucket);
    return () => {
      bucket.delete(l);
      if (!bucket.size) wordListeners.delete(g);
    };
  },
};

export const useRecite = <T>(select: (s: ReciteState) => T): T =>
  useSyncExternalStore(reciteStore.subscribe, () => select(state));

/** One word's flags: a position change re-renders only the words whose flags changed. */
export const useWordFlags = (g: number, marker?: boolean): number => {
  const subscribe = useCallback((listener: () => void) => reciteStore.subscribeWord(g, listener), [g]);
  return useSyncExternalStore(subscribe, () => wordFlags(state, g, marker));
};
