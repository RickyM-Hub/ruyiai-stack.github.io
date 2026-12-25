import { go, label, org, chat, forum, t, page, chapter, categories, category, introPages } from "./site.js";
import { esc, link, icon } from "./ui.js";
const homeLink = () => go("home", `<img alt="RuyiAI" src="assets/images/logos/logo-ruyi-title.svg">`, "logo");
const projectLinks = () =>
  Object.entries(introPages)
    .map(([key, name]) => go(key, name))
    .join("");
const newsLinks = () =>
  Object.keys(categories)
    .map((filter) => go("news", category(filter), "", { filter }))
    .join("");
export const communityLinks = () =>
  go("groups") +
  link(chat, t("交流频道 · Chat", "Chat · Zulip")) +
  link(forum, t("社区论坛 · Forum", "Forum")) +
  go("calendar") +
  go("contributor-guide") +
  go("contributor-guide", t("开展合作", "Collaborate"), "", { section: "collaborate" }) +
  go("ospp") +
  go("contributor-guide", t("实习计划", "Internships"), "", { section: "internships" });
export function navigation() {
  const dropdown = (key, text, links) =>
    `<div class="dropdown"><button data-toggle aria-expanded="false" aria-controls="menu-${key}">${text}${icon("down")}</button><div id="menu-${key}" hidden class="flyout">${links}</div></div>`;
  const item = (key, text) =>
    go(key, text, page === key || (key === "docs" && chapter(page)) ? "active" : "");
  return `<header class="mast"><div class="shell head">${homeLink()}
    <nav id="main-nav" class="menu" aria-label="RuyiAI">${item("home")}
    ${dropdown("projects", t("核心组件", "Components"), projectLinks())}${item("docs")}
    ${dropdown("news", label("news"), newsLinks())}
    ${dropdown("community", t("社区与合作", "Community"), communityLinks())}${item("about", t("关于", "About"))}${link(org, "GitHub", "mobile-repo")}</nav>
    <div class="utility"><button class="search" data-search aria-label="${t("搜索", "Search")}">${icon("search")}<span>${t("搜索", "Search")}</span><kbd>Ctrl K</kbd></button>
    <button class="language" data-lang>${icon("language")}${t("English", "中文")}</button>${link(org, icon("github") + "<span>GitHub</span>", "repo")}</div>
    <button class="nav-toggle" aria-label="${t("菜单", "Menu")}" aria-expanded="false" aria-controls="main-nav">${icon("menu")}</button></div></header>`;
}

const socialIcons = {
  x: "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z",
  linkedin:
    "M2 0h20a2 2 0 0 1 2 2v20a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2ZM3.6 9v11.5h3.5V9Zm1.75-5.65a2.05 2.05 0 1 0 0 4.1 2.05 2.05 0 1 0 0-4.1ZM9.5 9v11.5H13v-6.2c0-1.6.7-2.6 2.2-2.6 1.4 0 1.9 1 1.9 2.6v6.2h3.5v-6.8c0-3.5-1.5-5-4.1-5a3.95 3.95 0 0 0-3.6 2V9Z",
  wechat:
    "M8.7 2.2C3.9 2.2 0 5.5 0 9.5c0 2.2 1.2 4.2 3.1 5.6l-.7 2.9 3-1.7a10 10 0 0 0 3.4.6C7.6 11.5 12.5 7.5 17.3 8c-.6-3.3-4.2-5.8-8.6-5.8ZM5.8 6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4Zm5.8 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4ZM16.8 9c-4 0-7.2 2.7-7.2 6.1s3.2 6.1 7.2 6.1c1 0 2-.2 2.8-.5l2.5 1.4-.6-2.35A5.8 5.8 0 0 0 24 15.1c0-3.4-3.2-6.1-7.2-6.1Zm-2.4 3a1 1 0 1 0 0 2 1 1 0 1 0 0-2Zm4.8 0a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z",
  github:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  zulip:
    "M22.767 3.589c0 1.209-.543 2.283-1.37 2.934l-8.034 7.174c-.149.128-.343-.078-.235-.25l2.946-5.9c.083-.165-.024-.368-.194-.368H4.452c-1.77 0-3.219-1.615-3.219-3.59C1.233 1.616 2.682 0 4.452 0h15.096c1.77-.001 3.219 1.614 3.219 3.589zM4.452 24h15.096c1.77 0 3.219-1.616 3.219-3.59 0-1.974-1.449-3.59-3.219-3.59H8.12c-.17 0-.277-.202-.194-.367l2.946-5.9c.108-.172-.086-.378-.235-.25l-8.033 7.173c-.828.65-1.37 1.725-1.37 2.934 0 1.974 1.448 3.59 3.218 3.59z",
  discourse:
    "M12.103 0C18.666 0 24 5.485 24 11.997c0 6.51-5.33 11.99-11.9 11.99L0 24V11.79C0 5.28 5.532 0 12.103 0zm.116 4.563c-2.593-.003-4.996 1.352-6.337 3.57-1.33 2.208-1.387 4.957-.148 7.22L4.4 19.61l4.794-1.074c2.745 1.225 5.965.676 8.136-1.39 2.17-2.054 2.86-5.228 1.737-7.997-1.135-2.778-3.84-4.59-6.84-4.585h-.008z",
};
export function footer() {
  const mark = (key) =>
    `<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${socialIcons[key]}"/></svg>`;
  const social = (url, name, key) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${name}" aria-label="${name}">${mark(key)}</a>`;
  return `<footer class="base"><div class="shell colophon">
    <div class="signature"><b>RuyiAI</b> <span>${t("构建开放的人工智能计算基础设施", "Building open infrastructure for AI computing")}</span></div>
    <span class="copyright">© 2026 ${t("中国科学院软件研究所", "Institute of Software, Chinese Academy of Sciences")}</span>
    <nav aria-label="${t("社交媒体", "Social media")}">
      ${social(org, "GitHub", "github")}
      ${social("https://x.com/ruyiai_stack", "X", "x")}
      ${social("https://www.linkedin.com/in/ruyiai/", "LinkedIn", "linkedin")}
      <button data-wechat aria-haspopup="dialog" aria-label="${t("微信公众号", "WeChat Official Account")}" title="${t("如意社区微信公众号", "openRuyi on WeChat")}">${mark("wechat")}</button>
      ${social(chat, "Zulip", "zulip")}${social(forum, t("RuyiAI 社区论坛", "RuyiAI Forum"), "discourse")}</nav>
  </div></footer>`;
}
