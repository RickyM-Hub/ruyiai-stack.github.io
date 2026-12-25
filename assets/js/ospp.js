import {
  t,
  go,
  chat,
  label,
  labels,
  en,
  params,
  section,
  page,
  normalizeSearch,
  change,
  loadJSON,
} from "./site.js";
import { $, all, icon, link } from "./ui.js";
const osppWiki = "https://fcnum915x9w2.feishu.cn/wiki/";
const osppEmail = "hongbin2019@iscas.ac.cn";
const osppSections = [
  ["ospp-overview", "开源之夏（OSPP）介绍", "About OSPP"],
  ["ospp-contact", "如何联系我们并参与项目", "How to get in touch and apply"],
  ["ospp-work", "项目实施规范", "Project guidelines"],
  ["ospp-projects", "开源之夏项目", "OSPP projects"],
];

const osppYears = ["2026"];
const osppEditions = {};
export async function loadOspp(year = osppYear()) {
  if (!osppEditions[year]) osppEditions[year] = await loadJSON(`community/ospp/${year}/projects.json`);
}
export const loadOsppIndex = () => Promise.allSettled(osppYears.map(loadOspp));
export const osppKeywords = `${osppYears.join(" ")} Open Source Promotion Plan 飞书项目总览 Feishu overview`;
export const osppYear = () => (osppYears.includes(params.get("year")) ? params.get("year") : osppYears[0]);

export function osppSearchEntries() {
  return osppYears.flatMap((year) => {
    if (!osppEditions[year]) return [];
    const { overview, participation, rules, projects } = osppEditions[year];
    const kind = `${label("ospp")} ${year}`;
    const shared = [year, ...labels.ospp, "Open Source Promotion Plan", "飞书 Feishu"];
    const sections = [overview, [...participation, osppEmail], rules].map((content, i) => {
      const [section, ...title] = osppSections[i];
      return {
        key: "ospp",
        opts: { year, section },
        kind,
        title: t(...title),
        names: normalizeSearch(title.join(" ")),
        text: normalizeSearch([...shared, ...content.flat(2)].join(" ")),
      };
    });
    return sections.concat(
      projects.map(({ id, name, title, field, level, mentor, problem, outcome }) => ({
        key: "ospp",
        opts: { year, section: "ospp-" + id },
        kind: `${kind} · ${id}`,
        title: t(...name) + " · " + t(...title),
        names: normalizeSearch([id, ...name, ...title].join(" ")),
        text: normalizeSearch([...shared, mentor, ...field, ...level, ...problem, ...outcome].join(" ")),
      })),
    );
  });
}

// Several projects can share the last available scroll position on tall screens.
export function osppReadingSection() {
  const style = getComputedStyle($("#ospp-overview"));
  const edge = parseFloat(style.scrollMarginTop);
  // A project may stop below the reading edge when the footer comes into view.
  // Allow the same one-line nudge at that scroll limit as at the top of a project.
  const line = parseFloat(style.lineHeight);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - line) {
    const pinned = section && document.getElementById(section);
    if (pinned && pinned.matches(".ospp article") && pinned.getBoundingClientRect().top >= edge - 1)
      return section;
    return $(".ospp article:last-of-type").id;
  }
  const projectEdge = edge + line;
  return all(".ospp .reading-main [id]")
    .filter(
      (node) =>
        node.getBoundingClientRect().top <= (node.matches("article, #ospp-contact") ? projectEdge : edge + 1),
    )
    .at(-1)?.id;
}
// Keep the pre-rotation reading point even if reflow fires scroll before resize.
let osppView;
export function setupOspp(markSection) {
  osppView = { width: innerWidth, markSection };
  $("#ospp-year").onchange = (e) => change({ year: e.target.value, section: null });
}
export function osppActiveLink(links) {
  const id = osppReadingSection();
  if (osppView.width === innerWidth) osppView.anchor = id;
  const chapter = id?.startsWith("ospp-rule-") ? "ospp-work" : id;
  return links.find((a) => new URLSearchParams(a.hash.slice(1)).get("section") === chapter) || links[0];
}
addEventListener("resize", () => {
  if (page !== "ospp" || !$(".ospp") || !osppView || osppView.width === innerWidth) return;
  osppView.width = innerWidth;
  if (osppView.anchor) document.getElementById(osppView.anchor)?.scrollIntoView();
  osppView.markSection();
});
function osppRow({ id, name, title, field, level, mentor, record, problem, outcome }) {
  const url = `https://summer.ospp.ac.cn/org/prodetail/${id}?list=org&navpage=org&lang=${t("zh", "en")}`;
  const author = en ? `${name[1]} <small lang="zh-CN">${name[0]}</small>` : name[0];
  const heading = `<span class="ospp-author">${author}</span> <span aria-hidden="true" class="ospp-divider">|</span> ${t(...title)}`;
  return `<article id="ospp-${id}">
    <h3>${link(osppWiki + record, heading)}</h3>
    <p><strong>${t("关键问题", "Key problem")}</strong>${t(...problem)}</p>
    <p><strong>${t("预期成果", "Expected outcomes")}</strong>${t(...outcome)}</p>
    <div class="ospp-meta"><span>${t(...field)}</span><span>${t("导师：", "Mentor: ")}${mentor}</span><span>${t(...level)}</span>
      ${link(url, t("OSPP 项目详情", "OSPP details") + " · " + id)}</div>
  </article>`;
}
export function osppPage() {
  const year = osppYear();
  const { record, org, repository, overview, participation, rules, projects } = osppEditions[year];
  const organization = org + "?lang=" + t("zh", "en");
  const actions = {
    choose: go("ospp", t("查看本页项目", "Browse projects") + icon("down"), "", {
      year,
      section: "ospp-projects",
    }),
    contact:
      link(chat, t("加入 RuyiAI 讨论", "Join the RuyiAI discussion")) +
      `<a href="mailto:${osppEmail}">${osppEmail}</a>`,
    apply: link(organization, t("在 OSPP 查看项目详情", "View projects on OSPP")),
  };
  const contents = t("本文目录", "On this page");
  const toc =
    osppSections.map(([section, ...title]) => go("ospp", t(...title), "depth2", { year, section })).join("") +
    projects
      .map(({ id, name, field }) =>
        go("ospp", t(...name) + ` <small>${t(...field)}</small>`, "depth3", { year, section: "ospp-" + id }),
      )
      .join("");
  const block = (index, body) => {
    const [id, ...title] = osppSections[index];
    return `<section id="${id}"><h2>${t(...title)}</h2>${body}</section>`;
  };
  return `<div class="shell reading standalone ospp">
    <div class="doc-row"><div class="crumb">${go("home", "RuyiAI")} / <span>${t("社区与合作", "Community")}</span></div>
      <label class="version"><span>${t("版本", "Version")}</span><select id="ospp-year" aria-label="${t("开源之夏年度版本", "OSPP edition")}">
        ${osppYears.map((y) => `<option${y === year ? " selected" : ""}>${y}</option>`).join("")}</select></label></div>
    <div class="reading-main">
      <h1>${t("RuyiAI <span>OSPP</span> 开源之夏", "Open Source Promotion Plan <span>(OSPP)</span>")}</h1>
      <div class="reading-tools"><details class="inline-toc"><summary>${contents}</summary>${toc}</details><button data-share>${t("复制链接", "Copy link")}</button></div>
      ${block(
        0,
        `<nav class="ospp-sources" aria-label="${t("相关资料", "Resources")}">
        ${link(osppWiki + record, t("飞书项目总览", "Feishu overview"))}
        ${link(organization, t("OSPP 官方组织页", "RuyiAI on OSPP"))}
        ${link(repository, t("GitHub 成果仓库", "Project repository on GitHub"))}
      </nav><p>${t(...overview)}</p>`,
      )}
      ${block(
        1,
        `<dl>${participation
          .map(
            ([key, title, body]) => `<div><dt>${t(...title)}</dt><dd>${t(...body)}
        <div class="ospp-sources">${actions[key]}</div></dd></div>`,
          )
          .join("")}</dl>`,
      )}
      ${block(2, `<ol>${rules.map(([id, title, body]) => `<li id="ospp-rule-${id}"><strong>${t(...title)}</strong><span>${t(...body)}</span></li>`).join("")}</ol>`)}
      ${block(3, projects.map(osppRow).join(""))}
    </div>
    <aside class="toc"><strong>${contents}</strong>${toc}<button data-share>${t("复制当前链接", "Copy link")} ${icon("external")}</button></aside>
  </div>`;
}
