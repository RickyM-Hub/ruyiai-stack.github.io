import { esc, icon } from "./ui.js";

export const org = "https://github.com/RuyiAI-Stack";
export const chat = "https://zulip.ruyicommunity.cn/#narrow/channel/4-RuyiAI";
export const forum = "https://ruyisdk.cn/c/21-category/21";
export const categories = {
  news: ["动态", "News"],
  blog: ["博客", "Blog"],
  events: ["事件", "Events"],
  insights: ["洞察", "Insights"],
};
export const labels = {
  home: ["首页", "Home"],
  docs: ["文档", "Docs"],
  news: ["博客与新闻", "Blog & news"],
  groups: ["工作组", "Working groups"],
  calendar: ["社区日程", "Calendar"],
  ospp: ["开源之夏", "OSPP"],
  intro: ["项目介绍", "Project introductions"],
  start: ["开始使用", "Get started"],
  topics: ["技术专题", "Technical topics"],
};

export async function loadJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

const entries = await loadJSON("search.json");
export const articles = Object.fromEntries(entries.map((item) => [item.id, item]));
export const posts = Object.fromEntries(
  entries.filter((item) => Object.hasOwn(categories, item.group)).map((item) => [item.id, item]),
);
const introductions = entries.filter((item) => item.group === "intro" && item.id.startsWith("intro-"));
export const projects = Object.fromEntries(
  introductions.map((item) => {
    const id = item.id.slice(6);
    return [id, articles[id].title[0]];
  }),
);
export const introPages = Object.fromEntries(
  introductions.map((item) => [item.id, projects[item.id.slice(6)]]),
);
export const chapters = ["intro", "start", ...Object.keys(projects)].map((group) => [
  group,
  ...entries.filter((item) => item.group === group).map((item) => item.id),
]);
export const chapter = (key) => {
  const group = articles[key]?.group;
  if (group !== "community" && !Object.hasOwn(categories, group)) return group;
};

export let page, section, params, en;
export const t = (zh, english) => (en ? english : zh);
export const label = (key) => t(...(articles[key]?.title || labels[key]));
export const category = (key) => t(...categories[key]);
export const normalizeSearch = (text) => text.toLowerCase().replace(/[‐‑]/g, "-");

function entryPoint(key) {
  if (key === "home") return "index.html";
  if (key === "news" || Object.hasOwn(posts, key)) return "blog-news.html";
  if (["groups", "calendar", "ospp"].includes(key)) return "community.html";
  return "docs.html";
}

export function href(key, opts = {}) {
  const query = new URLSearchParams({ page: key, lang: en ? "en" : "zh" });
  for (const [k, v] of Object.entries(opts)) if (v) query.set(k, v);
  return `${entryPoint(key)}#${query}`;
}

export function go(key, text = "", cls = "", opts = {}) {
  return `<a href="${esc(href(key, opts))}" class="${cls}">${text || esc(label(key))}</a>`;
}
export const more = (key, text, opts) => go(key, text + " " + icon("arrow"), "more", opts);
export function change(opts) {
  location.hash = href(page, { ...Object.fromEntries(params), ...opts }).split("#")[1];
}

// Legacy bookmarks use docs.html?lang=en#article?section=heading.
export function readRoute() {
  const initial = document.body.dataset.page;
  const hash = location.hash.slice(1);
  const [legacy, query] = hash.split("?");
  params = new URLSearchParams(hash.includes("=") && !query ? hash : query);
  page = params.get("page") || initial;
  if (legacy && !legacy.includes("=")) {
    if (initial === "home") params.set("section", legacy === "journey" ? "usage" : legacy);
    else page = legacy;
  }
  if (page === "runtime") page = "trex";
  if (page === "insights") {
    page = "news";
    params.set("filter", "insights");
  }
  if (
    !Object.hasOwn(articles, page) &&
    !["docs", "home", "news", "groups", "calendar", "ospp"].includes(page)
  )
    page = initial;
  let language =
    params.get("lang") || new URLSearchParams(location.search).get("lang") || history.state?.lang;
  try {
    if (!language) language = localStorage.getItem("ruyiai-lang");
    else localStorage.setItem("ruyiai-lang", language === "en" ? "en" : "zh");
  } catch {
    /* Explicit language links also work without storage. */
  }
  en = language === "en";
  section = params.get("section");
  document.documentElement.lang = en ? "en" : "zh-CN";
  params.set("page", page);
  params.set("lang", en ? "en" : "zh");
  if (hash || initial !== page)
    history.replaceState(history.state, "", href(page, Object.fromEntries(params)));
  else history.replaceState({ ...history.state, lang: params.get("lang") }, "");
}
