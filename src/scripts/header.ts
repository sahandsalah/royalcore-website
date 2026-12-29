export {}; // Keeps the names of this file apart from other scripts.

const header = document.querySelector<HTMLElement>(".header")!;
const menu = document.querySelector<HTMLDialogElement>(".phone-menu")!;

// The header stays in view, and turns white below the colored top of the page.
const pageTop = document.querySelector("[data-top-area]");
const setColor = (white: boolean) => {
  header.dataset["follows"] = white ? "white" : "top";
};
setColor(false);
if (pageTop) {
  new IntersectionObserver(([entry]) => setColor(!entry!.isIntersecting), {
    rootMargin: `-${header.offsetHeight}px 0px 0px 0px`,
  }).observe(pageTop);
}

header
  .querySelector("[data-open-menu]")!
  .addEventListener("click", () => menu.showModal());
// The menu has no button on wide screens, so it must not stay open there.
matchMedia("(min-width: 68.75rem)").addEventListener("change", () =>
  menu.close(),
);

// The language list closes when the visitor does something else.
const languages = document.querySelector<HTMLDetailsElement>(
  "[data-language-menu]",
)!;
document.addEventListener("click", (event) => {
  if (!languages.contains(event.target as Node)) languages.open = false;
});
languages.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !languages.contains(event.relatedTarget as Node)) {
    languages.open = false;
  }
});
languages.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  languages.open = false;
  languages.querySelector("summary")!.focus();
});
