// History restoration can bypass HTTP revalidation entirely.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    window.location.reload();
  }
});
