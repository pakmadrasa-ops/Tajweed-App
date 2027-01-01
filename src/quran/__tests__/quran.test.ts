import { indexQuran, tokenG } from "..";
import type { LayoutData, QuranData } from "..";
import { basmala } from "../data";
import layout from "../../../assets/quran/layout.json";
import data from "../../../assets/quran/quran.json";
import wordGroups from "../../../assets/quran/word-groups.json";

const q = indexQuran(data as QuranData, layout as LayoutData, wordGroups);

test("g and SDK word positions round-trip across all 77,433 words; SDK words are 1-based", () => {
  expect(q.wordCount).toBe(77433);
  expect(q.refOf(0)).toEqual({ surah: 1, ayah: 1, word: 1 });
  expect(q.gOf({ surah: 1, ayah: 1, word: 1 })).toBe(0);
  expect(q.gOf({ surah: 114, ayah: 6, word: 3 })).toBe(77432);
  for (let g = 0; g < q.wordCount; g++) expect(q.gOf(q.refOf(g)!)).toBe(g);
});

test("positions outside the data map to null", () => {
  expect(q.gOf({ surah: 1, ayah: 1, word: 0 })).toBeNull();
  expect(q.gOf({ surah: 1, ayah: 1, word: 5 })).toBeNull();
  expect(q.gOf({ surah: 1, ayah: 7, word: 10 })).toBeNull();
  expect(q.gOf({ surah: 1, ayah: 8, word: 1 })).toBeNull();
  expect(q.gOf({ surah: 115, ayah: 1, word: 1 })).toBeNull();
  expect(q.refOf(q.wordCount)).toBeNull();
});

test("every word is laid out once, in order, and every marker closes its āyah", () => {
  const tokens = q.layout.pages.flatMap((p) => p.lines.flatMap((l) => (l.kind === "text" ? l.tokens : [])));
  const words = tokens.filter((t) => t >= 0);
  expect(words.length).toBe(q.wordCount);
  words.forEach((g, i) => expect(g).toBe(i));
  const markers = tokens.filter((t) => t < 0).map(tokenG);
  expect(markers.length).toBe(6236);
  for (const g of markers) expect(q.ayahEndG(q.ayahOfG(g))).toBe(g);
});

test("pages: range, page of a word, and where reciting from a page starts", () => {
  expect(q.pageCount).toBe(604);
  const [first, last] = q.pageRange(2);
  expect(q.pageOfG(first)).toBe(2);
  expect(q.pageOfG(last)).toBe(2);
  expect(q.pageOfG(first - 1)).toBe(1);
  // The word after a page's last is on the next page; there is none after the Quran's last word.
  expect(q.pageOfG(last + 1)).toBe(3);
  expect(q.pageOfG(q.wordCount)).toBe(604);
  expect(q.pageOfG(q.wordCount - 1)).toBe(604);
  expect(q.firstAyahOnPage(1)).toMatchObject({ s: 1, a: 1 });
  expect(q.firstAyahOnPage(2)).toMatchObject({ s: 2, a: 1 });
  expect(q.firstAyahOnPage(3)).toMatchObject({ s: 2, a: 6 });
  expect(q.surahOfPage(3).n).toBe(2);
  expect(q.juzOfPage(22)).toBe(2);
});

test("display text and markers", () => {
  expect(q.wordText(0)).toBe(data.ayahs[0].words[0]);
  expect(q.wordParts(27)).toEqual(["وَ", "لَا"]);
  expect(q.wordText(27)).toBe("وَ لَا");
  expect(q.wordParts(28)).toEqual(["الضَّآلِّیْنَ۠"]);
  expect(q.markerText(3)).toBe("۝١");
  expect(q.markerText(q.ayahEndG(q.ayahAt(2, 255)!))).toBe("۝٢٥٥");
});

test("the shared Bismillah uses the Indo-Pak spelling from 27:30", () => {
  expect(basmala).toBe("بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ");
  expect(q.ayahAt(1, 1)?.words.join(" ")).toBe(basmala);
});

test("every updated Quran display word is covered by one SDK word position", () => {
  for (const ayah of q.ayahs) {
    const rendered = Array.from({ length: q.sdkWordCount(ayah) }, (_, i) => q.wordParts(ayah.g0 + i)).flat();
    expect(rendered).toEqual(ayah.words);
  }
});
