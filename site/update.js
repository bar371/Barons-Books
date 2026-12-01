// Installed shortcuts may resume an old document without requesting its HTML.
(() => {
  const current = document.currentScript.dataset.release;
  if (current === "local" || !(navigator.standalone || matchMedia("(display-mode: standalone)").matches)) return;
  let checking = false, navigating = false, pending = "", timer;

  function applyUpdate() {
    clearTimeout(timer);
    if (!pending || navigating || document.hidden) return;
    const url = new URL(location.href);
    if (url.searchParams.get("release") === pending) return;
    const editing = document.querySelector(".modal:not([hidden]), .nt-form:not([hidden]), .mv-save:not([hidden]), .ed-new:not([hidden])");
    if (editing || window.LibraryEdits?.saving || url.hash || document.activeElement?.matches("input, textarea, select")) {
      timer = setTimeout(applyUpdate, 1500);
      return;
    }
    const selected = window.Library?.selectedId;
    if (selected) url.searchParams.set("book", selected);
    url.searchParams.set("release", pending);
    navigating = true;
    location.replace(url.href);
  }

  async function check() {
    if (checking || navigating || document.hidden) return;
    checking = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("release.json?t=" + Date.now(), { cache: "no-store", signal: controller.signal });
      if (!response.ok) return;
      const { release } = await response.json();
      pending = /^\d+-\d+$/.test(release) && release !== current ? release : "";
      applyUpdate();
    } catch { /* Offline or interrupted: check again on reconnect or resume. */ }
    finally { clearTimeout(timeout); checking = false; }
  }
  addEventListener("pageshow", check);
  addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
})();
