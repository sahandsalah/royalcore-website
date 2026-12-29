// Opens a picture over the page. Without this script the link opens it alone.
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[data-enlarge]");
  const dialog = document.querySelector<HTMLDialogElement>("dialog.enlarged");
  if (link && dialog) {
    event.preventDefault();
    const picture = dialog.querySelector("img")!;
    picture.src = link.href;
    picture.alt = link.dataset["enlarge"] ?? "";
    dialog.showModal();
  } else if (event.target === dialog) {
    dialog?.close(); // A tap beside the picture.
  }
});
