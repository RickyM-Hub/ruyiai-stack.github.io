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
import { people, teams, meetings, loadGroups, loadMeetings } from "./community.js";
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

// Titles are immediately searchable. Fetch Markdown only on the first full-text query.
const indexed = new WeakSet();
export async function searchBodies(index, refresh) {
  if (indexed.has(index)) return;
  indexed.add(index);
  const pending = index.filter((row) => articles[row.key]);
  async function worker() {
    while (pending.length) {
      const row = pending.shift();
      const results = await Promise.allSettled([false, true].map((en) => loadArticle(articles[row.key], en)));
      for (const result of results)
        if (result.status === "fulfilled") row.text += " " + normalizeSearch(result.value.text);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  refresh();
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
  for (const { date, time, access, title, details, team } of meetings) {
    index.push({
      key: "calendar",
      names: normalizeSearch(title.join(" ")),
      text: normalizeSearch([date, time, team, access, ...details].join(" ")),
      title: t(...title),
      kind: `${t("示例日程", "Sample meeting")} · ${date} · ${time} · ${access}`,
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
  input.oninput = () => {
    const words = normalizeSearch(input.value).trim().split(/\s+/).filter(Boolean);
    if (words.length)
      searchBodies(index, () => {
        if (modal.open && input.isConnected) input.oninput();
      });
    const matches = words.length
      ? index
          .filter(matchesQuery(words))
          .sort(
            (a, b) =>
              words.filter((w) => b.names.includes(w)).length -
              words.filter((w) => a.names.includes(w)).length,
          )
      : ["install", "example", "qwen", "calendar"].map((k) => index.find((item) => item.key === k));
    $("section", modal).innerHTML =
      matches
        .map(({ key, title, kind, opts }) => {
          const body = `<span>${esc(title)}<small>${esc(kind)}</small></span>`;
          return docLink(key, body + icon("arrow"), "dialog-link", opts);
        })
        .join("") || `<p>${t("没有匹配结果，请换个关键词。", "No results. Try another keyword.")}</p>`;
  };
  input.oninput();
  input.focus();
  communityEntries().then((entries) => {
    if (!input.isConnected || !modal.open) return;
    index.push(...entries);
    input.oninput();
  });
}
