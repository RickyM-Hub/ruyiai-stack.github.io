import { $, all, esc, picture, sample } from "./ui.js";
import { articles, posts, projects, page, params, section, href, go, label, t } from "./site.js";
import { articleId } from "./content.js";
import { parseMarkdown } from "./markdown.js";
import { prepareHeadings, slugifyHeadingId } from "./headings.js";
import { attachment, deck, storyImage, talk } from "./media.js";

function fragment(text) {
  // Resolve relative images before connecting them to the page.
  const template = document.createElement("template");
  template.innerHTML = parseMarkdown(
    text.replace(/\]\(#([^\n)]+)\)/g, (_, id) => `](#${id.replace(/ /g, "-")})`),
  );
  return template.content;
}

function resolveLinks(body, base, aliases, versionFor) {
  for (const a of all("a[href]", body)) {
    const raw = a.getAttribute("href");
    if (raw.startsWith("#")) {
      let id = raw.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        /* A heading can contain a literal percent sign. */
      }
      const target =
        aliases.get(id) || aliases.get(slugifyHeadingId(id)) || aliases.get(slugifyHeadingId(a.textContent));
      a.href = href(page, { section: target?.id || id, version: versionFor(page) });
      continue;
    }
    const url = new URL(raw, base);
    const key = articleId(url);
    if (key) {
      a.href = href(key, { section: url.hash.slice(1), version: versionFor(key) });
      if (page === "intro-" + key) a.className = "more";
    } else if (
      page === "contributor-guide" &&
      url.hostname === "summer.ospp.ac.cn" &&
      url.pathname.startsWith("/org/orgdetail/")
    ) {
      a.href = href("ospp");
      a.textContent = t("开源之夏 · 项目与实施规范", "OSPP projects and guidelines");
    } else if (url.origin === location.origin || url.hostname === "www.ruyiai.org") {
      if (url.pathname === "/") a.href = href("home");
      else if (/\/(docs|blog|blog-news)\.html$/.test(url.pathname) && url.hash) {
        const opts = new URLSearchParams(url.hash.slice(1));
        const target = opts.get("page") || url.hash.slice(1);
        if (Object.hasOwn(articles, target))
          a.href = href(target, { slide: opts.get("slide"), section: opts.get("section") });
      } else a.href = url.href;
    } else if (/^https?:$/.test(url.protocol)) {
      a.rel = "noopener noreferrer";
      a.target = "_blank";
    }
  }
}

function enhanceMedia(body, base) {
  const post = posts[page];
  // Only Markdown images are relative to the article. Players and slide decks
  // added below use site-relative asset URLs.
  for (const img of all("img[src]", body)) {
    const url = new URL(img.getAttribute("src"), base);
    const standalone = img.matches("p > img:only-child") && !img.parentElement.textContent.trim();
    if (standalone && post?.photo && url.href === new URL(post.photo, document.baseURI).href) {
      img.parentElement.remove();
      continue;
    }
    const caption = post?.diagrams?.[url.pathname.split("/").pop()];
    if (img.closest("a")) img.src = url.href;
    else if (post && standalone)
      img.parentElement.outerHTML = storyImage(url.href, caption ? t(...caption) : img.alt);
    else img.outerHTML = picture(url.href, img.alt || label(page));
  }
  if (post?.slides) {
    const pdf = $('a[href$=".pdf"]', body);
    const type = post.slides > 1 ? t("技术报告", "Technical report") : t("会议海报", "Conference poster");
    if (pdf)
      pdf.closest("p").outerHTML =
        deck(page, Number(params.get("slide"))) + attachment(post, post.tag + " · " + type);
  }
  if (post?.recordings) {
    for (const link of all('a[href^="https://www.youtube.com/watch"]', body))
      link.closest("p").outerHTML = talk(link.href);
  }
}

export function articleBody(content, versionFor = () => null) {
  const body = fragment(content.text);
  const item = articles[page];
  const base = new URL(content.path, document.baseURI);
  if (page === "overview") {
    const links = Object.keys(projects)
      .map((key) => go("intro-" + key, label(key)))
      .join(" · ");
    const block = document.createElement("section");
    block.innerHTML = `<h2>${t("项目介绍", "Project introductions")}</h2><p>${links}</p>`;
    body.append(block);
  }
  if (page === "about") {
    const wall = document.createElement("div");
    wall.id = "buddyContributors";
    body.append(wall);
  }
  const { aliases, headings } = prepareHeadings(body, item);
  if (content.original) {
    const zh = prepareHeadings(fragment(content.original.text), item);
    const target = zh.aliases.get(section);
    if (target && aliases.has(target.id)) aliases.set(section, aliases.get(target.id));
  }
  content.anchor = aliases.get(section)?.id;
  resolveLinks(body, base, aliases, versionFor);
  enhanceMedia(body, base);
  for (const pre of all("pre", body)) {
    const code = $("code", pre);
    if (!code) continue;
    const language = code.className.replace(/^language-/, "");
    // Marked expands leading tabs, but Make requires a tab before each recipe.
    if (language === "makefile") code.textContent = code.textContent.replace(/^ {4}/gm, "\t");
    pre.outerHTML = sample(language || t("代码", "Code"), code.innerHTML);
  }
  for (const table of all("table", body))
    table.outerHTML = `<div class="table-wrap" tabindex="0">${table.outerHTML}</div>`;
  const container = document.createElement("div");
  container.append(body);
  const toc = headings
    .map(({ node, label, level }) =>
      go(page, esc(label), "depth" + level, { version: versionFor(page), section: node.id }),
    )
    .join("");
  return { html: container.innerHTML, toc };
}
