// One tap sends the form once. The server also refuses a second copy.
const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
const button = form?.querySelector<HTMLButtonElement>("button[type=submit]");
form?.addEventListener("submit", () => {
  button!.disabled = true;
});
// The page comes back unchanged with the back button.
addEventListener("pageshow", () => {
  if (button) button.disabled = false;
});
