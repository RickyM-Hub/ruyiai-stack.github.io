(function () {
  const site = window.ruyiai;
  const t = window.ruyiaiGetText;
  const buddy = "https://buddy.ruyiai.org";
  const markdown = new Map();
  let catalog;

  // The article views and search share the same catalog and Markdown requests.
  function getCatalog() {
    if (!catalog) {
      catalog = fetch("./search.json").then(response => response.json()).then(items => {
        for (const item of items) {
          item.id = item.url.split("#")[1];
          item.href = item.url.slice(1);
        }
        return items;
      });
    }
    return catalog;
  }

  function loadMarkdown(url) {
    if (!markdown.has(url)) {
      const request = fetch(url).then(response => {
        if (!response.ok) throw new Error(response.statusText);
        return response.text();
      }).catch(error => {
        markdown.delete(url);
        throw error;
      });
      markdown.set(url, request);
    }
    return markdown.get(url);
  }

  async function resolveDocMarkdown(item, lang) {
    if (item.id === "example") return "```python\n" + site.example + "\n```";
    if (item.id === "runtime") {
      return lang === "en" ? "Welcome to RuyiAI Runtime documentation.\n\n(TBD)" : "欢迎查阅 RuyiAI 运行时环境文档。\n\n（待补充 TBD）";
    }
    if (lang === "en") {
      const url = item.markdownUrlEn || item.markdownUrl.replace(/\.md$/, ".en.md");
      return loadMarkdown(url).catch(() => loadMarkdown(item.markdownUrl));
    }
    return loadMarkdown(item.markdownUrl);
  }

  site.getCatalog = getCatalog;
  site.resolveDocMarkdown = resolveDocMarkdown;

  function stripMarkdownForSearch(md) {
    var text = String(md || "");
    text = text.replace(/^\s*```.*$/gm, " ");
    text = text.replace(/`([^`]+)`/g, " $1 ");
    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, " $1 ");
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, " $1 ");
    text = text.replace(/<[^>]+>/g, " ");
    text = text.replace(/^#{1,6}\s+/gm, "");
    text = text.replace(/^\s*>\s?/gm, "");
    text = text.replace(/^\s*[-*+]\s+/gm, "");
    text = text.replace(/^\s*\d+\.\s+/gm, "");
    text = text.replace(/\|/g, " ");
    text = text.replace(/\s+/g, " ").trim();
    return text;
  }

  async function buildSearchIndex(lang) {
    const items = await getCatalog();
    return Promise.all(items.map(async item => {
      const title = lang === "en" ? item.titleEn : item.title;
      const desc = lang === "en" ? item.descEn : item.desc;
      const md = await resolveDocMarkdown(item, lang).catch(() => "");
      const body = stripMarkdownForSearch(md);
      const plainLower = [item.title, item.titleEn, desc, body].join(" ").toLowerCase();
      return { title, desc, body, plainLower, href: item.href, source: "RuyiAI" };
    }));
  }

  async function loadBuddyIndex() {
    const response = await fetch(buddy + "/search.json", { credentials: "omit", redirect: "error" });
    if (!response.ok) return [];
    const items = await response.json();
    if (!Array.isArray(items)) return [];
    const entries = [];
    for (const item of items) {
      if (typeof item?.title !== "string" || typeof item.text !== "string" || typeof item.url !== "string") continue;
      if (!/^\/(?![\\/])/.test(item.url) || /[\r\n\t]/.test(item.url)) continue;
      const url = new URL(item.url, buddy);
      if (url.origin !== buddy) continue;
      const plainLower = (item.title + " " + item.text).toLowerCase();
      entries.push({ title: item.title, body: item.text, plainLower, href: url.href, source: "Buddy Compiler" });
    }
    return entries;
  }

  function containsAllTerms(textLower, terms) {
    for (var i = 0; i < terms.length; i += 1) {
      if (textLower.indexOf(terms[i]) === -1) return false;
    }
    return true;
  }

  function extractSnippet(entry, query) {
    var q = String(query || "").trim().toLowerCase();
    var source = entry.body || entry.desc || "";
    if (!source) return "";
    if (!q) return source.slice(0, 120);
    var lower = source.toLowerCase();
    var idx = lower.indexOf(q);
    if (idx === -1) return source.slice(0, 120);
    var start = Math.max(0, idx - 24);
    var end = Math.min(source.length, idx + q.length + 48);
    var prefix = start > 0 ? "..." : "";
    var suffix = end < source.length ? "..." : "";
    return prefix + source.slice(start, end) + suffix;
  }

  function searchDocs(entries, query, limit) {
    var q = String(query || "").trim();
    if (!q) return [];
    var qLower = q.toLowerCase();
    var terms = qLower.split(/\s+/).filter(function (t) { return !!t; });
    if (!terms.length) return [];
    var ranked = entries.map(function (entry) {
      var titleLower = (entry.title || "").toLowerCase();
      var plainLower = entry.plainLower || "";
      var titleMatched = containsAllTerms(titleLower, terms);
      var plainMatched = containsAllTerms(plainLower, terms);
      if (!titleMatched && !plainMatched) return { entry: entry, score: -1 };

      // Ranking: title hits first, then earlier exact position in full text.
      var score = 0;
      if (titleMatched) score += 2000;
      var firstIdx = plainLower.indexOf(qLower);
      if (firstIdx !== -1) {
        score += 1200 - Math.min(firstIdx, 1000);
      } else {
        // Multi-term query: favor entries where terms appear earlier overall.
        var posSum = 0;
        for (var i = 0; i < terms.length; i += 1) {
          var p = plainLower.indexOf(terms[i]);
          posSum += (p === -1 ? 1000 : Math.min(p, 1000));
        }
        score += 600 - Math.min(posSum, 550);
      }
      return { entry: entry, score: score };
    }).filter(function (r) { return r.score >= 0; });
    ranked.sort(function (a, b) { return b.score - a.score; });
    return ranked.slice(0, limit || 8).map(function (r) {
      return {
        href: r.entry.href,
        source: r.entry.source,
        title: r.entry.title,
        snippet: extractSnippet(r.entry, q)
      };
    });
  }

  const dialog = document.createElement("dialog");
  dialog.id = "lookup";
  dialog.setAttribute("aria-labelledby", "searchLabel");
  dialog.innerHTML = `
    <form method="dialog">
      <label id="searchLabel" for="searchQuery"></label>
      <button>${site.icon("x")}</button>
    </form>
    <input id="searchQuery" type="search" autocomplete="off" autofocus />
    <div class="results" aria-live="polite"></div>`;
  document.body.append(dialog);
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".results");
  const indexes = {};
  let remoteIndex;
  let revision = 0;

  function showResults(entries, message) {
    const focused = document.activeElement.href;
    results.replaceChildren();
    if (!entries.length) {
      results.textContent = message;
      return;
    }
    for (const entry of entries) {
      const link = document.createElement("a");
      link.href = entry.href;
      if (link.origin === buddy) {
        const url = new URL(link.href);
        url.searchParams.set("lang", window.ruyiaiLang);
        link.href = url.href;
      }
      const title = document.createElement("span");
      title.textContent = entry.title;
      const source = document.createElement("small");
      source.textContent = entry.source;
      link.append(title, source);
      if (entry.snippet) {
        const snippet = document.createElement("p");
        snippet.textContent = entry.snippet;
        link.append(snippet);
      }
      results.append(link);
      if (link.href === focused) link.focus();
    }
  }

  async function updateResults() {
    const current = ++revision;
    const query = input.value.trim();
    if (!query) {
      const links = document.querySelectorAll("[data-get-started] a");
      showResults(Array.from(links, a => ({ title: a.textContent, href: a.href, source: "RuyiAI" })));
      return;
    }
    const lang = window.ruyiaiLang;
    if (!indexes[lang]) indexes[lang] = buildSearchIndex(lang);
    if (!remoteIndex) remoteIndex = loadBuddyIndex().catch(() => []);
    results.textContent = t("doc.loading");
    try {
      const local = await indexes[lang];
      if (current !== revision) return;
      showResults(searchDocs(local, query, 12), t("search.empty"));
      // Remote results are optional and must never hold up the local ones.
      const remote = await remoteIndex;
      if (current !== revision || !remote.length) return;
      showResults(searchDocs(local.concat(remote), query, 15), t("search.empty"));
    } catch {
      if (current === revision) results.textContent = t("doc.error");
    }
  }

  function openSearch() {
    if (document.querySelector("dialog[open]")) return;
    site.closeMenus();
    dialog.querySelector("button").setAttribute("aria-label", t("nav.close"));
    dialog.querySelector("label").textContent = t("doc.search");
    input.placeholder = t("search.placeholder");
    input.value = "";
    updateResults();
    dialog.showModal();
    input.focus();
  }

  document.querySelector("[data-search]").addEventListener("click", openSearch);
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
  });
  input.addEventListener("input", updateResults);
  dialog.addEventListener("keydown", event => {
    if (event.isComposing) return;
    const links = Array.from(results.querySelectorAll("a"));
    if (event.key === "Enter" && event.target === input) links[0]?.click();
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const index = links.indexOf(event.target) + (event.key === "ArrowUp" ? -1 : 1);
    (links[index] || input).focus();
  });
  results.addEventListener("click", event => {
    if (event.target.closest("a")) dialog.close();
  });
})();
