// Interaction manners (the user, 2026-12-07: "handle double clicking … selection, double click, right clicking, all of it").
// What a stray double-click, drag or right-click does on things that are not text:
//  - double- or triple-clicking a control, a picture or a scripted demo never selects the words around it;
//  - pictures, icons, canvases and demos cannot be dragged off as ghost images;
//  - right-click keeps the browser menu wherever it is useful (text, links, fields, real photos, a live selection)
//    and is quiet on controls, decorative art and demos, where the menu offers nothing.
// Text stays selectable and copyable everywhere; fields and editors are never touched.
const CONTROL = `button, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="option"], summary, select, a`;
const EDITABLE = `input, textarea, [contenteditable=""], [contenteditable="true"], .scopeguard`;
const ART = `canvas, svg, img[alt=""], img:not([alt]), [aria-hidden="true"], [data-demo], [class^="ss-"], [class*=" ss-"], .sf, .tb-sheet, .cp, .dt-dots`;
const el = (e: Event) => (e.target instanceof Element ? e.target : null);

export function startManners() {
  const down = (e: MouseEvent) => {
    const t = el(e); if (!t || e.detail < 2 || t.closest(EDITABLE)) return;
    if (t.closest(`${CONTROL}, ${ART}, label`)) e.preventDefault();          // no word selection from a second click
  };
  const menu = (e: MouseEvent) => {
    const t = el(e); if (!t || t.closest(EDITABLE) || t.closest("a[href]")) return;
    const sel = window.getSelection(); if (sel && !sel.isCollapsed) return;   // let people copy what they selected
    if (t.closest(`${ART}, button, [role="button"], [role="tab"], [role="switch"], summary`)) e.preventDefault();
  };
  const drag = (e: DragEvent) => {
    const t = el(e); if (!t || t.closest(EDITABLE)) return;
    if (t.closest(`img, svg, canvas, ${ART}`) || (t.closest(CONTROL) && !t.closest("a[href]"))) e.preventDefault();
  };
  document.addEventListener("mousedown", down, true);
  document.addEventListener("contextmenu", menu, true);
  document.addEventListener("dragstart", drag, true);
  return () => {
    document.removeEventListener("mousedown", down, true);
    document.removeEventListener("contextmenu", menu, true);
    document.removeEventListener("dragstart", drag, true);
  };
}
