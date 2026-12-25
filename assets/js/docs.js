import {
  page,
  params,
  t,
  change,
  label,
  articles,
  chapter,
  chapters,
  projects,
  introPages,
  go,
  more,
} from "./site.js";
import { $, icon, openBox, esc } from "./ui.js";
import { articleBody } from "./article.js";
const backgroundDocs = Object.keys(articles).filter((key) => chapter(key) === "topics");
const projectOf = (k) => (Object.hasOwn(projects, chapter(k)) ? chapter(k) : null);
export const archiveKey = (k) => (k === "triton" ? "triton-riscv-overview" : k);
const hasArchive = (k) => !!projectOf(k) && !!articles[archiveKey(k)]?.archiveUrl;
export const archived = () => params.get("version") === "archive" && hasArchive(page);
const versionFor = (k) =>
  archived() && projectOf(k) === projectOf(page) && hasArchive(k) ? "archive" : null;
function projectSnapshot() {
  const [, ...keys] = chapters.find(([g]) => g === projectOf(page));
  // Triton's landing page and first chapter share a single source in the archive.
  return keys.filter(
    (k, i) => hasArchive(k) && keys.findIndex((other) => archiveKey(other) === archiveKey(k)) === i,
  );
}
export const docLink = (k, text, cls, opts) => go(k, text, cls, { ...opts, version: versionFor(k) });
const startTitle = (k) => (projects[k] ? t("项目首页", "Overview") : introPages[k] || esc(label(k)));
const docOptions = () =>
  projectOf(page)
    ? `<label class="version"><span>${t("版本", "Version")}</span><select id="version" aria-label="${t("文档版本", "Documentation version")}">
  <option value="latest">${t("当前版", "Latest")}</option>
  ${hasArchive(page) ? `<option value="archive" ${archived() ? "selected" : ""}>${t("早期快照", "Archive")}</option>` : ""}
  <option value="versions">${t("所有版本…", "All versions…")}</option></select></label>`
    : "";
function indexPanel() {
  const snapshot = archived() ? projectSnapshot() : null;
  const entries = chapters
    .map(
      ([
        group,
        ...keys
      ]) => `<details ${group === chapter(page) || (page === "docs" && ["intro", "start"].includes(group)) ? "open" : ""}>
    <summary>${label(group)}${icon("down")}</summary>
    ${(snapshot && group === projectOf(page) ? snapshot : keys).map((k) => docLink(k, startTitle(k))).join("")}
  </details>`,
    )
    .join("");
  return `<aside class="side"><button data-index aria-controls="doc-index" aria-expanded="false">${icon("split")}<span></span></button>
    <nav id="doc-index">${docLink("docs", t("全部文档", "All documentation"), "all-docs")}${entries}</nav></aside>`;
}
let folded = false;
const narrow = matchMedia("(max-width:850px)");
function setIndex(open) {
  const b = $("[data-index]");
  if (!b) return;
  $(".reading").classList.toggle("folded", !open);
  $("#doc-index").hidden = !open;
  b.setAttribute("aria-expanded", open);
  b.title = open ? t("收起目录", "Collapse index") : t("展开目录", "Show index");
  $("span", b).textContent = b.title;
}
export function setupIndex() {
  setIndex(!narrow.matches && !folded);
  const active = archived() ? projectSnapshot().find((k) => archiveKey(k) === archiveKey(page)) : page;
  const hit = $(`.side a[href*="#page=${active}&"],.side a[href$="#page=${active}"]`);
  if (hit) {
    hit.setAttribute("aria-current", "page");
    if (!narrow.matches) $(".side").scrollTop = Math.max(0, hit.offsetTop - 450);
  }
  $("[data-index]").onclick = () => {
    const open = $("#doc-index").hidden;
    setIndex(open);
    if (!narrow.matches) folded = !open;
  };
  const project = projectOf(page);
  if (!project) return;
  $("#version").onchange = (e) => {
    if (e.target.value === "versions") {
      e.target.value = archived() ? "archive" : "latest";
      const archive = hasArchive(project)
        ? go(hasArchive(page) ? page : project, t("早期快照", "Archive"), "", { version: "archive" })
        : "";
      openBox(
        t("文档版本", "Documentation versions"),
        `<section class="versions"><div><b>${label(project)}</b>${go(page, t("当前版", "Latest"))}${archive}</div>
        <p>${archive ? t("早期快照仅包含已归档的章节。版本切换只适用于本项目文档。", "The snapshot includes archived chapters only. Editions apply just to this project’s documentation.") : t("当前仅提供一个文档版本。", "Only the current edition is available.")}</p></section>`,
      );
    } else change({ version: e.target.value === "archive" ? "archive" : null, section: null });
  };
}
narrow.addEventListener("change", () => setIndex(!narrow.matches && !folded));
export function docs() {
  const paths = [
    ["install", "terminal"],
    ["example", "code"],
    ["tutorial", "graph"],
    ["qwen", "boxes"],
  ];
  return `<div class="shell reading docs-layout doc-hub">${indexPanel()}<section class="reading-main">
    <div class="crumb">${go("home", "RuyiAI")} / ${label("docs")}</div><h1>RuyiAI ${t("文档", "documentation")}</h1>
    <p class="lead">${t("了解软件栈的组成，从编译第一个 PyTorch 函数到在 RISC-V 上执行模型推理。", "Explore the stack, compile a PyTorch function and run a model on RISC-V.")}</p>
    <button class="lookup" data-search>${icon("search")}${t("搜索文档、示例与技术文章…", "Search docs, examples and posts…")}<kbd>Ctrl K</kbd></button>
    <div class="doc-heading"><h2>${label("intro")}</h2>${more("overview", label("overview"))}</div>
    <div class="project-docs">${Object.keys(projects)
      .map(
        (k) => `<section><h3>${label(k)}</h3><p>${t(...articles["intro-" + k].summary)}</p>
      <div>${more("intro-" + k, t("了解项目", "Introduction"))}${more(k, t("查看文档", "Documentation"))}</div></section>`,
      )
      .join("")}</div>
    <h2>${label("start")}</h2><div class="doc-list">${paths.map(([k, sym]) => go(k, icon(sym) + label(k) + icon("arrow"))).join("")}</div>
  </section></div>`;
}
export function reader(content) {
  const group = chapter(page),
    { html, toc } = articleBody(content, versionFor);
  const crumb = group ? `${docLink("docs")} / <span>${label(group)}</span>` : label(page);
  const order = archived()
    ? projectSnapshot()
    : backgroundDocs.includes(page)
      ? backgroundDocs
      : chapters.flatMap(([, ...keys]) => keys);
  const pos = archived() ? order.findIndex((k) => archiveKey(k) === archiveKey(page)) : order.indexOf(page);
  const pager = group
    ? [pos - 1, pos + 1]
        .map((n, i) =>
          docLink(
            order[n] || "docs",
            `<small>${i ? t("下一篇", "Next") : t("上一篇", "Previous")}</small>${esc(label(order[n] || "docs"))}`,
          ),
        )
        .join("")
    : go("groups") + go(page === "about" ? "contributor-guide" : "about");
  return `<div class="shell reading ${group ? "docs-layout" : "standalone"}">${group ? indexPanel() : ""}<article class="reading-main">
    <div class="doc-row"><div class="crumb">${go("home", "RuyiAI")} / ${crumb}</div>${docOptions()}</div><h1 id="docsTitle">${esc(label(page))}</h1>
    ${archived() ? `<p class="notice">${t("正在阅读早期文档快照：", "Archived documentation: ")}${label(archiveKey(page))} · ${go(page, t("切换到当前版", "Read latest"))}</p>` : ""}
    <div class="reading-tools">${toc ? `<details class="inline-toc"><summary>${t("本文目录", "On this page")}</summary>${toc}</details>` : ""}<button data-share>${t("复制链接", "Copy link")}</button></div>
    <div class="prose">${html}</div><div class="pager">${pager}</div></article>
    <aside class="toc">${toc ? `<strong>${t("本文目录", "On this page")}</strong>${toc}` : ""}<button data-share>${t("复制当前链接", "Copy link")} ${icon("external")}</button></aside></div>`;
}
