import { t } from "./site.js";

const paths = {
  arrow: "M4 12h16m-6-6 6 6-6 6",
  external: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  search: "M19 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16.5 16.5l5 5",
  language: "M2 5h12M8 2v3M4 8c1.5 4 4 6 7 8m1-11C11 11 7 15 3 17m9 5 5-13 5 13m-8-4h6",
  github:
    "M9 19c-4.3 1.4-4.3-2-6-2.5m12.8 5v-3.4a3.2 3.2 0 0 0-1-2.5c3.5-.4 7.2-1.7 7.2-7a5.4 5.4 0 0 0-1.5-3.8A5 5 0 0 0 20.3 1S19 1 16.4 2.5a14.7 14.7 0 0 0-8 0C5.7 1 4.4 1 4.4 1a5.2 5.2 0 0 0-.1 3.8 5.6 5.6 0 0 0-1.5 3.8c0 5.3 3.5 6.6 7.1 7a3.3 3.3 0 0 0-.9 2.5v3.4",
  boxes: "m12 2 9 5-9 5-9-5 9-5ZM3 7v10l9 5 9-5V7M12 12v10M7.5 4.5l9 5",
  file: "M13 2H5a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9ZM13 2v7h7M8 13h8m-8 4h5",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M5 5 19 19M5 19 19 5",
  graph: "M4 3h6v5H4zM14 16h6v5h-6zM15 3h5v5h-5zM4 16h5v5H4zM7 8v8M17.5 8v8M7 12h10",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 3l-4 18",
  book: "M12 6a9 9 0 0 0-10-1v14a9 9 0 0 1 10 1 9 9 0 0 1 10-1V5a9 9 0 0 0-10 1v14",
  terminal: "M2 4h20v16H2zM6 9l3 3-3 3m6 0h5",
  chart: "M3 3v18h18M8 16v-4m5 4V6m5 10V9",
  expand: "M14 4h6v6M4 14v6h6M20 4l-7 7M4 20l7-7",
  split: "M3 4h18v16H3zM12 4v16",
  save: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
};
export const icon = (name) =>
  `<svg class="i i-${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
export const $ = (q, root = document) => root.querySelector(q);
export const canvas = $("#canvas"),
  modal = $("dialog");

export function closeMenus(except) {
  for (const btn of canvas.querySelectorAll(".head [aria-expanded=true]")) {
    const target = document.getElementById(btn.getAttribute("aria-controls"));
    if (btn === except || target.contains(except)) continue;
    btn.setAttribute("aria-expanded", "false");
    if (btn.hasAttribute("data-toggle")) target.hidden = true;
    else target.classList.remove("open");
  }
}

export const all = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export const link = (url, label, cls = "") =>
  `<a href="${esc(url)}" class="${cls}" target="_blank" rel="noopener noreferrer">${label} ${icon("external")}</a>`;

export function picture(src, alt) {
  return `<button class="picture" data-picture="${esc(src)}" aria-label="${esc(alt)}"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">${icon("expand")}</button>`;
}
export function sample(file, code) {
  return `<figure class="sample"><figcaption><span>${icon("code")} ${esc(file)}</span><button data-copy>${t("复制代码", "Copy code")}</button></figcaption><pre tabindex="0"><code>${code}</code></pre></figure>`;
}

export function openBox(heading, content) {
  modal.innerHTML = `<div class="dialog-title"><div><div class="kicker">RuyiAI</div><h2 id="heading">${esc(heading)}</h2></div><button data-close aria-label="${t("关闭", "Close")}">${icon("close")}</button></div>${content}`;
  modal.showModal();
  modal.scrollTop = 0;
}
let statusTimer;
export async function copy(text) {
  const status = $("#status");
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = t("已复制", "Copied");
  } catch {
    const tmp = document.createElement("textarea");
    tmp.value = text;
    document.body.append(tmp);
    tmp.select();
    status.textContent = document.execCommand("copy")
      ? t("已复制", "Copied")
      : t("请选中内容手动复制", "Select and copy manually");
    tmp.remove();
  }
  status.hidden = false;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => (status.hidden = true), 1800);
}
