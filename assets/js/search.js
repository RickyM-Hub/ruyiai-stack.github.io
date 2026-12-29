import {
  t,
  label,
  articles,
  posts,
  category,
  categories,
  chapter,
  labels,
  normalizeSearch,
  projects,
} from "./site.js";
import { $, icon, modal, openBox, esc } from "./ui.js";
import { docLink } from "./docs.js";
import {
  people,
  teams,
  meetings,
  loadGroups,
  loadMeetings,
  sampleSchedule,
  meetingTime,
} from "./community.js";
import { osppSearchEntries, osppKeywords, loadOsppIndex } from "./ospp.js";
import { loadArticle } from "./content.js";

export function searchEntry(key) {
  const item = articles[key];
  const group = chapter(key);
  const names = [key, ...(item?.title || labels[key]), ...(labels[group] || []), ...(item?.keywords || [])];
  if (key === "ospp") names.push(osppKeywords);
  const post = posts[key];
  if (post) names.push(...categoryNames(post));
  const text = key === "groups" ? JSON.stringify({ people, teams }) : JSON.stringify(item?.summary || []);
  return {
    key,
    names: normalizeSearch(names.join(" ")),
    text: normalizeSearch(text),
    title: label(key),
    kind: group ? label(group) : post ? category(post.group) : "RuyiAI",
  };
}
function categoryNames(post) {
  const fields = [
    ...categories[post.group],
    post.date,
    post.tag,
    post.art,
    post.authors || post.by || ["RuyiAI 团队", "RuyiAI Team"],
    post.format,
    post.caption,
    post.figure,
    post.credit,
    post.pdf,
    post.filename,
  ];
  if (post.pdf) fields.push("PDF 附件", "PDF download");
  if (post.paper) fields.push("在线论文 PDF", "Paper PDF (online)");
  if (post.recordings)
    fields.push(
      "演讲幻灯片",
      "Talk slides",
      ...Object.values(post.recordings).flatMap((r) => [r.pdf, r.filename, r.title]),
    );
  return fields.flat().concat(Object.values(post.diagrams || {}).flat());
}
export const matchesQuery =
  (words) =>
  ({ names, text }) =>
    words.every((word) => names.includes(word) || text.includes(word));

// Index each translation independently and batch new results into a single frame.
export function createBodySearch(index, refresh) {
  const queue = index
    .filter((row) => articles[row.key])
    .flatMap((row) => [
      { row, english: false },
      { row, english: true },
    ]);
  let started = false,
    remaining = queue.length,
    frame,
    failed = false;
  async function worker() {
    while (queue.length) {
      const { row, english } = queue.shift();
      try {
        const { text } = await loadArticle(articles[row.key], english);
        row.text += " " + normalizeSearch(text);
      } catch {
        failed = true;
      }
      remaining--;
      frame ??= requestAnimationFrame(() => {
        frame = null;
        refresh();
      });
    }
  }
  return () => {
    if (!started) {
      started = true;
      for (let i = 0; i < 8; i++) worker();
    }
    if (remaining) return t("正在搜索全文…", "Searching articles…");
    return failed ? t("部分文章未能加载，请重试。", "Some articles could not be loaded. Try again.") : "";
  };
}

// Avoid replacing a focused link when an unrelated article finishes loading.
export function resultList(container) {
  let previous;
  return (html) => {
    if (html === previous) return;
    previous = html;
    const focused = container.contains(document.activeElement) && document.activeElement.href;
    container.innerHTML = html;
    if (focused)
      [...container.querySelectorAll("a")].find((a) => a.href === focused)?.focus({ preventScroll: true });
  };
}

async function communityEntries() {
  await Promise.allSettled([loadGroups(), loadMeetings(), loadOsppIndex()]);
  const index = [searchEntry("groups"), ...osppSearchEntries()];
  for (const [id, person] of Object.entries(people)) {
    index.push({
      key: "groups",
      names: normalizeSearch(person.name.join(" ")),
      text: normalizeSearch(person.focus.join(" ")),
      title: t(...person.name),
      kind: label("groups") + " · " + t(...person.focus),
      opts: { section: id },
    });
  }
  for (const row of meetings) {
    const { date, access, title, details = [], team, location } = row;
    const time = meetingTime(row);
    index.push({
      key: "calendar",
      names: normalizeSearch(title.join(" ")),
      text: normalizeSearch([date, time, team, access, location, ...details].join(" ")),
      title: t(...title),
      kind: [sampleSchedule ? t("示例日程", "Sample meeting") : label("calendar"), date, time, access]
        .filter(Boolean)
        .join(" · "),
      opts: { date, access, section: "agenda" },
    });
  }
  return index;
}

export function lookup() {
  const keys = ["home", "docs", "news", "calendar", "ospp", ...Object.keys(articles)];
  const index = keys.map(searchEntry);
  const title = t("搜索 RuyiAI", "Search RuyiAI");
  openBox(
    title,
    `<input autofocus type="search" placeholder="PyTorch, ${projects.triton}…" aria-label="${title}"><section aria-live="polite"></section>`,
  );
  const input = $("input", modal);
  const render = resultList($("section", modal));
  let loadingCommunity = true;
  const searchBodies = createBodySearch(index, () => {
    if (modal.open && input.isConnected && input.value.trim()) input.oninput();
  });
  input.oninput = () => {
    const words = normalizeSearch(input.value).trim().split(/\s+/).filter(Boolean);
    const status = words.length
      ? searchBodies() || (loadingCommunity && t("正在搜索社区…", "Searching community…"))
      : "";
    const matches = words.length
      ? index
          .filter(matchesQuery(words))
          .sort(
            (a, b) =>
              words.filter((w) => b.names.includes(w)).length -
              words.filter((w) => a.names.includes(w)).length,
          )
      : ["install", "example", "qwen", "calendar"].map((k) => index.find((item) => item.key === k));
    const links = matches
      .map(({ key, title, kind, opts }) => {
        const body = `<span>${esc(title)}<small>${esc(kind)}</small></span>`;
        return docLink(key, body + icon("arrow"), "dialog-link", opts);
      })
      .join("");
    render(
      links + (status ? `<p>${status}</p>` : "") ||
        `<p>${t("没有匹配结果，请换个关键词。", "No results. Try another keyword.")}</p>`,
    );
  };
  input.oninput();
  input.focus();
  communityEntries().then((entries) => {
    if (!input.isConnected || !modal.open) return;
    loadingCommunity = false;
    index.push(...entries);
    input.oninput();
  });
}
