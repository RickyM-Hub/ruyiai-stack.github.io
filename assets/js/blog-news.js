import {
  page,
  params,
  en,
  t,
  label,
  posts,
  go,
  more,
  href,
  categories,
  category,
  normalizeSearch,
} from "./site.js";
import { $, esc, icon } from "./ui.js";
import { articleBody } from "./article.js";
import { ciDemo, storyImage, credit, illustration } from "./media.js";
import { searchEntry, matchesQuery, createBodySearch, resultList } from "./search.js";
const categoryNotes = {
  news: [
    "这里记录项目的新进展：功能合入、版本与技术报告发布，以及社区公告。",
    "Follow feature merges, releases, new technical reports and community announcements.",
  ],
  blog: [
    "开发者分享实现方法、调试过程和真机测试经验。",
    "Developers explain how they build, debug and test on real hardware.",
  ],
  events: [
    "查看社区主办或参与的大会、分论坛、实训、演讲和海报展示。",
    "Explore conferences, tracks, workshops, talks and poster sessions hosted or attended by the community.",
  ],
  insights: [
    "只收录已正式发表的会议论文，附作者、会议和原文链接。",
    "Published conference papers only, with authors, venues and links to the original work.",
  ],
};
const teamByline = ["RuyiAI 团队", "RuyiAI Team"];
const postKeys = Object.keys(posts);
const postFormat = (k) =>
  posts[k].format ||
  (posts[k].pdf
    ? ["PDF 附件", "PDF download"]
    : posts[k].paper
      ? ["在线论文 PDF", "Paper PDF (online)"]
      : []);
const featuredPosts = ["coscon-26", "pytorch-riscv-ci", "compass"];
function coverArt(k, thumb = false) {
  const { photo, art, tone } = posts[k];
  if (photo) return `<img src="${photo}" alt="">`;
  const lines = Array.from({ length: 14 }, (_, j) => {
    if (tone === 1 || tone === 4)
      return `<path d="M185 ${310 + j * 11} C355 ${204 + j * 11} 285 ${80 + j * 12} 400 ${83 + j * 11} S490 ${-53 + j * 11} 630 ${-96 + j * 11}"/>`;
    if (tone === 2)
      return `<rect x="${315 - j * 4}" y="${-12 + j * 12}" width="225" height="225" rx="22" transform="rotate(${28 + j * 2} 418 120)"/>`;
    return `<rect x="${350 - j * 9}" y="${65 - j * 9}" width="${130 + j * 18}" height="${130 + j * 18}" rx="12" transform="translate(0 36) scale(1 .73) rotate(45 415 130)"/>`;
  }).join("");
  return `<svg class="artwork tone-${tone}" viewBox="${thumb ? "285 0 265 265" : "0 0 540 265"}" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <g fill="none" stroke="currentColor" stroke-width="2">${lines}</g>
    ${thumb ? "" : `<text x="30" y="47" font-size="18" letter-spacing="-.5" font-weight="700">RuyiAI</text><text x="28" y="222" font-size="${art.length > 10 ? 34 : 44}" font-weight="650" letter-spacing="-1.5">${art}</text>`}</svg>`;
}
function postMeta(k) {
  const p = posts[k],
    format = t(...postFormat(k));
  const date =
    p.date.length === 4
      ? p.date
      : new Intl.DateTimeFormat(en ? "en-US" : "zh-CN", { dateStyle: "medium", timeZone: "UTC" }).format(
          new Date(p.date),
        );
  return `<span class="post-meta"><b>${category(p.group)}</b> · ${p.authors ? p.tag : `<time datetime="${p.date}">${date}</time>`}${format ? " · " + format : ""}</span>`;
}
function feature(k) {
  return go(k, `<div class="post-art">${coverArt(k)}</div><h3>${esc(label(k))}</h3>${postMeta(k)}`, "post");
}
export const postCards = (keys) => `<div class="post-grid">${keys.map(feature).join("")}</div>`;
function storyRow(k) {
  const p = posts[k],
    author = p.authors ? p.authors.split(",")[0] + " et al." : t(...(p.by || teamByline));
  return go(
    k,
    `<div class="post-art">${coverArt(k, true)}</div><div class="row-copy">${postMeta(k)}
    <h3>${esc(label(k))}</h3><p>${esc(t(...p.summary))}</p></div><div class="row-author">${esc(author)}</div>${icon("arrow")}`,
    "story-row",
  );
}
function selectedCategory() {
  const f = params.get("filter");
  return f === "talks" ? "events" : Object.hasOwn(categories, f) ? f : "";
}
export function news() {
  const filter = selectedCategory(),
    search = t("搜索文章", "Search posts");
  return `<div class="shell journal"><h1>${label("news")}</h1>
    <div class="journal-bar"><nav aria-label="${label("news")}">${["", ...Object.keys(categories)]
      .map(
        (f) =>
          `<a href="${esc(href("news", { filter: f }))}" ${f === filter ? 'aria-current="page"' : ""}>${f ? category(f) : t("全部", "All")}</a>`,
      )
      .join("")}</nav>
      <label>${icon("search")}<input type="search" placeholder="${search}" aria-label="${search}" value="${esc(params.get("q") || "")}"></label></div>
    ${filter ? "" : `<section class="spotlight" aria-label="${t("精选", "Featured")}">${featuredPosts.map(feature).join("")}</section>`}
    <section class="latest"><h2 aria-live="polite"></h2>${filter ? `<p class="category-note">${t(...categoryNotes[filter])}</p>` : ""}<div class="stories"></div></section></div>`;
}
export function setupJournal() {
  const filter = selectedCategory(),
    input = $(".journal input"),
    spot = $(".spotlight"),
    list = $(".stories");
  const index = postKeys.filter((k) => !filter || posts[k].group === filter).map(searchEntry);
  const render = resultList(list);
  const searchBodies = createBodySearch(index, () => {
    if (input.isConnected && input.value.trim()) show();
  });
  const headings = {
    news: ["项目与社区动态", "Project and community news"],
    blog: ["技术博客", "Engineering blog"],
    events: ["会议、专场与演讲", "Conferences, workshops and talks"],
    insights: ["会议论文", "Conference papers"],
  };
  function show() {
    const words = normalizeSearch(input.value).split(/\s+/).filter(Boolean);
    const status = words.length ? searchBodies() : "";
    const keys = index.filter(matchesQuery(words)).map((entry) => entry.key);
    if (spot) spot.hidden = !!words.length;
    $(".latest h2").textContent = words.length
      ? t(`搜索结果 · ${keys.length}`, `Results · ${keys.length}`)
      : filter
        ? t(...headings[filter])
        : t("最新发布", "Latest");
    const count = params.has("more") ? keys.length : 6;
    let html = keys.slice(0, count).map(storyRow).join("");
    if (keys.length > count)
      html += `<button class="load-posts">${t("加载更多", "Load more")} ${icon("down")}</button>`;
    if (status) html += `<p role="status">${status}</p>`;
    render(
      html ||
        `<p>${t("没有找到匹配的文章。", "No matching posts.")} <button data-clear-query>${t("清空搜索", "Clear search")}</button></p>`,
    );
  }
  function update() {
    history.replaceState(null, "", "#" + params);
    show();
  }
  input.oninput = () => {
    if (input.value) params.set("q", input.value);
    else params.delete("q");
    params.delete("more");
    update();
  };
  list.onclick = (e) => {
    if (e.target.closest("[data-clear-query]")) {
      input.value = "";
      input.oninput();
      input.focus();
    }
    if (e.target.closest(".load-posts")) {
      params.set("more", "1");
      update();
      list.children[6].focus({ preventScroll: true });
    }
  };
  show();
}
export function postReader(content) {
  const p = posts[page];
  const related = postKeys
    .filter((k) => k !== page)
    .sort((a, b) => (posts[b].group === p.group) - (posts[a].group === p.group));
  const by = p.authors ? p.tag : t(...(p.by || teamByline));
  const art =
    page === "pytorch-riscv-ci"
      ? ciDemo()
      : p.slides || page === "EuroLLVM2023"
        ? ""
        : p.photo
          ? storyImage(p.photo, t(...p.caption), credit(p), "story-cover")
          : `<div class="post-art story-cover">${coverArt(page)}</div>`;
  return `<article class="shell story"><header><div class="story-top">${go("news", label("news"))} / ${go("news", category(p.group), "", { filter: p.group })}</div>
    <h1 id="docsTitle">${esc(label(page)).replaceAll("RISC-V", "<span>RISC-V</span>")}</h1><div class="byline"><span>${esc(by)}</span>${p.authors ? "" : `<time datetime="${p.date}">${p.date}</time>`}
      <button data-share>${t("复制链接", "Copy link")}</button></div></header>${art}
    <div class="prose">${articleBody(content).html + illustration(p)}</div></article>
    <section class="shell headlines"><div class="use-top"><h2>${t("相关阅读", "Related posts")}</h2>${more("news", t("查看全部", "View all"))}</div>${postCards(related.slice(0, 3))}</section>`;
}
