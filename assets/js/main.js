import { page, section, params, en, readRoute, articles, posts, change, label, t } from "./site.js";
import { canvas, modal, $, all, closeMenus, openBox, copy, esc, link } from "./ui.js";
import { navigation, footer } from "./navigation.js";
import { landing, mountCarousel, selectUse } from "./home.js";
import { docs, reader, archived, archiveKey, setupIndex } from "./docs.js";
import { loadArticle } from "./content.js";
import { news, postReader, setupJournal } from "./blog-news.js";
import { setupContributors } from "./contributors.js";
import { calendar, groupsPage, loadGroups, loadMeetings } from "./community.js";
import { osppPage, osppYear, osppReadingSection, osppActiveLink, setupOspp, loadOspp } from "./ospp.js";
import { lookup } from "./search.js";

const pages = { home: landing, docs, news, groups: groupsPage, calendar, ospp: osppPage };
const loadPage = { groups: loadGroups, calendar: loadMeetings, ospp: loadOspp };
window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
gtag("js", new Date());
gtag("config", "G-EKPLN2R848");
let unmountEvents,
  revision = 0;
// A compact menu and its desktop flyouts share the same controls.
for (const query of ["(max-width:965px)", "(orientation:portrait)"]) {
  matchMedia(query).addEventListener("change", () => closeMenus());
}

async function route() {
  const current = ++revision;
  readRoute();
  modal.close();
  unmountEvents?.();
  if (params.has("version") && !archived()) {
    params.delete("version");
    history.replaceState(history.state, "", "#" + params);
  }
  if (page === "ospp" && params.has("year") && params.get("year") !== osppYear()) {
    params.set("year", osppYear());
    history.replaceState(history.state, "", "#" + params);
  }

  const render = posts[page] ? postReader : pages[page] || reader;
  const article = articles[archived() ? archiveKey(page) : page];
  let content;
  try {
    if (article) {
      content = await loadArticle(article, en, archived());
      if (current !== revision) return;
      const legacyTarget = article.sectionAliases?.[section];
      if (en && typeof legacyTarget === "string" && legacyTarget !== "docsTitle") {
        content.original = await loadArticle(article, false, archived());
      }
    } else if (loadPage[page]) {
      await loadPage[page]();
    }
  } catch {
    if (current !== revision) return;
    canvas.innerHTML =
      navigation() +
      `<main id="main" tabindex="-1" class="shell destination"><h1>${esc(label(page))}</h1><p role="alert">${t("无法加载内容，请刷新页面重试。", "Could not load content. Please reload to try again.")}</p></main>` +
      footer();
    return;
  }
  if (current !== revision) return;
  document.title =
    render === landing
      ? "RuyiAI · " + t("让 AI 运行在 RISC-V 上", "Run AI on RISC-V")
      : label(page) + " · RuyiAI";
  canvas.innerHTML = navigation() + `<main id="main" tabindex="-1">${render(content)}</main>` + footer();
  // Use the shared heading ID on subsequent language changes, even for a translated bookmark.
  if (content?.anchor) params.set("section", content.anchor);
  if ($(".side")) setupIndex();
  if (page === "news") setupJournal();
  if (page === "about") setupContributors();
  if (page === "ospp") setupOspp(markSection);
  unmountEvents = $("#meetings") ? mountCarousel($("#meetings")) : null;
  canvas.focus({ preventScroll: true });
  const anchor = section && document.getElementById(content?.anchor || section);
  const top = history.state?.top;
  if (top != null) window.scrollTo(0, top);
  else if (anchor) {
    anchor.scrollIntoView();
    document.fonts.ready.then(() => {
      if (anchor.isConnected) anchor.scrollIntoView();
    });
  } else window.scrollTo(0, 0);
  markSection();
}
function activeDocLink(links) {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  const requested = params.get("section");
  let current = links[0];
  for (const link of links) {
    const id = new URLSearchParams(link.hash.slice(1)).get("section");
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    // Short final sections can share the same scroll position at the bottom.
    if (atEnd && id === requested && top >= $(".mast").offsetHeight && top < innerHeight) return link;
    if (top < 155) current = link;
  }
  return atEnd && scrollY > 0 ? links.at(-1) : current;
}
function markSection() {
  const links = all(".toc a");
  if (!links.length) return;
  const active = $(".ospp") ? osppActiveLink(links) : activeDocLink(links);
  for (const a of links) a.classList.toggle("selected", a === active);
}
function copiedCode(code) {
  // Imported terminal transcripts start commands with "$ " and may include output.
  if (!code.startsWith("$ ")) return code;
  const commands = [];
  for (const line of code.split("\n")) {
    if (line.startsWith("$ ")) commands.push(line.slice(2));
    else if (commands.at(-1)?.endsWith("\\")) commands.push(line);
  }
  return commands.join("\n");
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a"),
    btn = e.target.closest("button");
  if (a?.matches(".skip")) {
    e.preventDefault();
    $("#main").focus();
    return;
  }
  if (!btn?.matches(".head [aria-expanded]")) closeMenus();
  if (
    a?.hash &&
    a.origin === location.origin &&
    a.hash.startsWith("#page=") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.shiftKey
  ) {
    modal.close();
    history.replaceState({ ...history.state, top: scrollY }, "");
    e.preventDefault();
    if (a.href === location.href) history.replaceState(null, "");
    else history.pushState(null, "", a.href);
    route();
    return;
  }
  if (e.target === modal) modal.close();
  if (e.target.matches(".diagram img")) e.target.classList.toggle("full-size");
  if (!btn) return;
  const d = btn.dataset;
  if (btn.matches(".head [aria-expanded]")) {
    closeMenus(btn);
    const open = btn.getAttribute("aria-expanded") === "false";
    btn.setAttribute("aria-expanded", String(open));
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    if ("toggle" in d) panel.hidden = !open;
    else panel.classList.toggle("open", open);
  }
  if ("lang" in d) {
    const opts = { lang: en ? "zh" : "en" };
    if (page === "ospp") {
      history.replaceState({ ...history.state, top: scrollY }, "");
      opts.section = osppReadingSection();
    }
    change(opts);
  }
  if ("search" in d) lookup();
  if ("wechat" in d)
    openBox(
      t("如意社区微信公众号", "openRuyi on WeChat"),
      `<div class="wechat-card">
    <img alt="${t("如意社区公众号二维码", "QR code for openRuyi on WeChat")}" src="assets/images/wechat.jpg">
    <p>${t("微信扫码关注如意社区，获取 RuyiAI 动态", "Scan in WeChat to follow openRuyi for RuyiAI news")}</p>
    ${link("https://mp.weixin.qq.com/s/O820g-c22YngzjYV5kMnAg", t("阅读中国峰会回顾", "Read the China Summit recap"))}</div>`,
    );
  if ("close" in d) modal.close();
  if ("copy" in d) copy(copiedCode($("code", btn.closest("figure")).textContent));
  if ("share" in d) copy(location.href);
  if (d.picture) {
    const alt = $("img", btn).alt;
    openBox(alt, `<div class="diagram"><img src="${esc(d.picture)}" alt="${esc(alt)}"></div>`);
  }
  if (d.use) selectUse(d.use);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.open) {
    const prev = $(".head [aria-expanded=true]");
    closeMenus();
    prev?.focus();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !modal.open) {
    e.preventDefault();
    closeMenus();
    lookup();
  }
  if (e.key === "Enter" && !e.isComposing && e.target.matches("dialog input")) {
    // Closing the search restores focus. Don't also activate that underlying control.
    e.preventDefault();
    $(".dialog-link", modal)?.click();
  }
});
history.scrollRestoration = "manual";
addEventListener("popstate", route);

addEventListener("scroll", markSection, { passive: true });
route();
