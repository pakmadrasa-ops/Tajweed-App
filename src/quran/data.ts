import { indexQuran } from ".";
import type { LayoutData, QuranData } from ".";
import layout from "../../assets/quran/layout.json";
import data from "../../assets/quran/quran.json";
import wordGroups from "../../assets/quran/word-groups.json";

/** The bundled Quran: 114 surahs, 6,236 āyāt, 604 Madani pages. */
export const quran = indexQuran(data as QuranData, layout as LayoutData, wordGroups);

const sourceBasmala = data.ayahs.find((ayah) => ayah.s === 27 && ayah.a === 30);
if (!sourceBasmala) throw new Error("Quran data is missing the Bismillah spelling at 27:30");
const basmalaStart = sourceBasmala.words.indexOf("بِسْمِ");
if (basmalaStart < 0) throw new Error("Quran data is missing the Bismillah text at 27:30");

/** Indo-Pak spelling, taken from the Bismillah within 27:30 without its waqf mark. */
export const basmala = sourceBasmala.words.slice(basmalaStart, basmalaStart + 4).join(" ").replace(/\u06D9$/u, "");
export const basmalaPreview = basmala.split(" ").slice(0, 2).join(" ");
