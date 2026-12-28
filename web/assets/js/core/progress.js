/* Per-lesson progress stored in localStorage; elements with data-activity count as activities. */
import { $, $$ } from "./dom.js";

export const LESSON = document.body.dataset.lesson || "general";

/* ---------------------------------------------------------------------------
   Progress (localStorage)
   ------------------------------------------------------------------------- */
const Progress = {
  key: `course.progress.${LESSON}`,
  load() { try { return JSON.parse(localStorage.getItem(this.key)) || { done: {} }; } catch { return { done: {} }; } },
  ids() { return [...new Set($$("[data-activity]").map(e => e.dataset.activity))]; },
  isDone(id) { return !!this.load().done[id]; },
  done(id) {
    if (!id) return;
    const p = this.load();
    if (!p.done[id]) p.done[id] = Date.now();
    localStorage.setItem(this.key, JSON.stringify(p));
    this.render();   // also saves the totals
  },
  render() {
    const ids = this.ids(), p = this.load();
    if (!ids.length) return;
    const n = ids.filter(id => p.done[id]).length;
    // For the home page. `done` keeps the activities removed from the lesson; `count` leaves them out.
    p.total = ids.length; p.count = n;
    localStorage.setItem(this.key, JSON.stringify(p));
    const bar = $(".topbar .progress .bar span"), lbl = $(".topbar .progress .lbl");
    if (bar) bar.style.width = 100 * n / ids.length + "%";
    if (lbl) lbl.textContent = `${n} / ${ids.length} activities`;
    document.dispatchEvent(new Event("course:progress"));
  },
};

export { Progress };
