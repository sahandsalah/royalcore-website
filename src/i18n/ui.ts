import type { Locale } from "./config";

/**
 * Fixed words of the website. The Arabic and Kurdish words must be checked by
 * a person before the website goes live.
 */
const en = {
  skip: "Skip to content",
  menu: "Menu",
  language: "Language",
  home: "Home",
  tagline: "Strong core. Fast forward.",
  buildingTitle: "The new ROYALCORE website is being built",
  buildingText: "This is the foundation of the website. The pages come next.",
  notFoundTitle: "Page not found",
  notFoundText: "This page does not exist or was moved.",
  backHome: "Go to the homepage",
  untranslated: "This page is not available in English yet.",
  readEnglish: "Read it in English",
};

export type Words = Record<keyof typeof en, string>;

const ar: Words = {
  skip: "انتقل إلى المحتوى",
  menu: "القائمة",
  language: "اللغة",
  home: "الرئيسية",
  tagline: en.tagline,
  buildingTitle: "موقع ROYALCORE الجديد قيد الإنشاء",
  buildingText: "هذا أساس الموقع. الصفحات هي الخطوة التالية.",
  notFoundTitle: "الصفحة غير موجودة",
  notFoundText: "هذه الصفحة غير موجودة أو تم نقلها.",
  backHome: "اذهب إلى الصفحة الرئيسية",
  untranslated: "هذه الصفحة غير متوفرة بالعربية بعد.",
  readEnglish: "اقرأها بالإنجليزية",
};

const ckb: Words = {
  skip: "بڕۆ بۆ ناوەڕۆک",
  menu: "لیست",
  language: "زمان",
  home: "سەرەکی",
  tagline: en.tagline,
  buildingTitle: "ماڵپەڕی نوێی ROYALCORE دروست دەکرێت",
  buildingText: "ئەمە بناغەی ماڵپەڕەکەیە. پەڕەکان هەنگاوی دواترن.",
  notFoundTitle: "پەڕەکە نەدۆزرایەوە",
  notFoundText: "ئەم پەڕەیە بوونی نییە یان گوازراوەتەوە.",
  backHome: "بڕۆ بۆ پەڕەی سەرەکی",
  untranslated: "ئەم پەڕەیە هێشتا بە کوردی بەردەست نییە.",
  readEnglish: "بە ئینگلیزی بیخوێنەوە",
};

export const WORDS: Record<Locale, Words> = { en, ar, ckb };
