(function () {
  // Docs and blog share the original Markdown renderer, TOC and navigation.
  const site = window.ruyiai;
  const t = window.ruyiaiGetText;
  const blog = document.body.dataset.page === "blog";
  const defaultDocId = blog ? "triton-on-riscv" : "overview";
  const sidebar = document.querySelector(".docs-sidebar details");
  const nav = sidebar.querySelector("nav");
  const bodyEl = document.getElementById("docsBody");
  const narrow = matchMedia("(max-width: 800px)");
  const nextSteps = {
    install: ["example", "tutorial"],
    example: ["tutorial", "compiler"],
    tutorial: ["compiler", "operator-lang"],
    overview: ["install", "compiler"],
    compiler: ["build-methods", "add-pass"]
  };
  var inPageTocScrollCleanup = null;

  function getCurrentLang() {
    return (typeof window.ruyiaiLang !== "undefined" && window.ruyiaiLang === "en") ? "en" : "zh";
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseInlineMarkdown(text) {
    var html = escapeHtml(text);
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return html;
  }

  function simpleMarkdownToHtml(md) {
    var lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
    var out = [];
    var inCode = false;
    var codeLanguage = "";
    var inHtmlComment = false;
    var codeBuf = [];
    var paraBuf = [];
    var listBuf = [];
    var listType = null;

    function flushParagraph() {
      if (!paraBuf.length) return;
      out.push("<p>" + parseInlineMarkdown(paraBuf.join(" ")) + "</p>");
      paraBuf = [];
    }

    function flushList() {
      if (!listBuf.length) return;
      var tag = listType === "ol" ? "ol" : "ul";
      out.push("<" + tag + ">");
      listBuf.forEach(function (item) {
        out.push("<li>" + parseInlineMarkdown(item) + "</li>");
      });
      out.push("</" + tag + ">");
      listBuf = [];
      listType = null;
    }

    function flushCode() {
      if (!inCode) return;
      out.push('<pre><code class="language-' + codeLanguage + '">' + escapeHtml(codeBuf.join("\n")) + "</code></pre>");
      inCode = false;
      codeBuf = [];
    }

    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line || "");
    }

    function parseTableCells(line) {
      var text = String(line || "").trim();
      if (text.startsWith("|")) text = text.slice(1);
      if (text.endsWith("|")) text = text.slice(0, -1);
      return text.split("|").map(function (c) { return c.trim(); });
    }

    function isLikelyTableRow(line) {
      return /^\s*\|.*\|\s*$/.test(line || "");
    }

    function isHtmlStartWithoutClose(line) {
      return /^\s*<[A-Za-z][^>]*$/.test(line || "");
    }

    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i];
      if (!inCode) {
        if (inHtmlComment) {
          if (line.indexOf("-->") !== -1) inHtmlComment = false;
          continue;
        }
        if (line.indexOf("<!--") !== -1) {
          if (line.indexOf("-->") === -1 || line.indexOf("<!--") > line.indexOf("-->")) {
            inHtmlComment = true;
          }
          // Ignore HTML comments in fallback mode.
          continue;
        }
      }

      if (/^\s*```/.test(line)) {
        flushParagraph();
        flushList();
        if (inCode) {
          flushCode();
        } else {
          inCode = true;
          codeLanguage = line.trim().slice(3).match(/^[\w+-]+/)?.[0] || "";
          codeBuf = [];
        }
        continue;
      }

      if (inCode) {
        codeBuf.push(line);
        continue;
      }

      var heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        flushParagraph();
        flushList();
        var level = heading[1].length;
        out.push("<h" + level + ">" + parseInlineMarkdown(heading[2]) + "</h" + level + ">");
        continue;
      }

      // Horizontal rules like --- *** ___
      if (/^\s*([-*_]\s*){3,}\s*$/.test(line)) {
        flushParagraph();
        flushList();
        out.push("<hr>");
        continue;
      }

      // Blockquote lines like: > note
      var blockquote = line.match(/^\s*>\s?(.*)$/);
      if (blockquote) {
        flushParagraph();
        flushList();
        out.push("<blockquote><p>" + parseInlineMarkdown(blockquote[1]) + "</p></blockquote>");
        continue;
      }

      // Keep raw HTML blocks (e.g. <img ... />) as-is in fallback mode.
      if (/^\s*<[^>]+>\s*$/.test(line)) {
        flushParagraph();
        flushList();
        out.push(line.trim());
        continue;
      }

      // Keep multi-line raw HTML tags (e.g. <iframe ... \n ... >) in fallback mode.
      if (isHtmlStartWithoutClose(line)) {
        flushParagraph();
        flushList();
        var htmlBuf = [line];
        while (i + 1 < lines.length) {
          i += 1;
          htmlBuf.push(lines[i]);
          if (lines[i].indexOf(">") !== -1) break;
        }
        out.push(htmlBuf.join("\n"));
        continue;
      }

      // GitHub-style markdown table:
      // | h1 | h2 |
      // |----|----|
      // | c1 | c2 |
      if (isLikelyTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        flushParagraph();
        flushList();
        var headers = parseTableCells(line);
        out.push("<table>");
        out.push("<thead><tr>");
        headers.forEach(function (h) {
          out.push("<th>" + parseInlineMarkdown(h) + "</th>");
        });
        out.push("</tr></thead>");
        out.push("<tbody>");
        i += 2;
        while (i < lines.length && isLikelyTableRow(lines[i])) {
          var cells = parseTableCells(lines[i]);
          out.push("<tr>");
          for (var c = 0; c < headers.length; c += 1) {
            out.push("<td>" + parseInlineMarkdown(cells[c] || "") + "</td>");
          }
          out.push("</tr>");
          i += 1;
        }
        out.push("</tbody></table>");
        i -= 1;
        continue;
      }

      var listItem = line.match(/^\s*[-*+]\s+(.*)$/);
      var orderedItem = line.match(/^\s*\d+\.\s+(.*)$/);
      if (listItem) {
        flushParagraph();
        if (listType && listType !== "ul") flushList();
        listType = "ul";
        listBuf.push(listItem[1]);
        continue;
      }
      if (orderedItem) {
        flushParagraph();
        if (listType && listType !== "ol") flushList();
        listType = "ol";
        listBuf.push(orderedItem[1]);
        continue;
      }

      if (!line.trim()) {
        flushParagraph();
        flushList();
        continue;
      }

      paraBuf.push(line.trim());
    }

    flushParagraph();
    flushList();
    flushCode();
    return out.join("\n");
  }

  function parseMarkdown(md) {
    var raw = (md || "").trim();
    if (!raw) return "";
    if (typeof marked === "undefined") return simpleMarkdownToHtml(raw);
    if (typeof marked.parse === "function") return marked.parse(raw);
    if (typeof marked === "function") return marked(raw);
    return simpleMarkdownToHtml(raw);
  }

  function slugifyHeadingId(text) {
    var s = String(text || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\u4e00-\u9fff_-]+/g, "");
    if (!s) s = "section";
    if (s.length > 80) s = s.slice(0, 80);
    return s;
  }

  function ensureHeadingIds(bodyEl) {
    if (!bodyEl) return;
    var used = {};
    var headings = bodyEl.querySelectorAll("h1, h2, h3, h4, h5, h6");
    for (var i = 0; i < headings.length; i += 1) {
      var h = headings[i];
      if (h.id) {
        used[h.id] = true;
        continue;
      }
      var base = slugifyHeadingId(h.textContent || "");
      var id = base;
      var n = 0;
      while (used[id] || document.getElementById(id)) {
        n += 1;
        id = base + "-" + n;
      }
      used[id] = true;
      h.id = id;
    }
  }

  function scrollToDocHeading(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pruneEmptyTocLists(ul) {
    Array.prototype.forEach.call(ul.children, function (li) {
      var nested = null;
      for (var j = 0; j < li.children.length; j += 1) {
        if (li.children[j].tagName === "UL") {
          nested = li.children[j];
          break;
        }
      }
      if (nested) {
        pruneEmptyTocLists(nested);
        if (!nested.children.length) nested.remove();
      }
    });
  }

  function refreshInPageToc() {
    var bodyEl = document.getElementById("docsBody");
    var tocAside = document.getElementById("docsToc");
    var tocNav = document.getElementById("docsTocNav");
    if (!bodyEl || !tocAside || !tocNav) return;

    if (typeof window.ruyiaiGetText === "function") {
      tocAside.setAttribute("aria-label", window.ruyiaiGetText("doc.onThisPage"));
    }

    if (inPageTocScrollCleanup) {
      inPageTocScrollCleanup();
      inPageTocScrollCleanup = null;
    }

    ensureHeadingIds(bodyEl);
    var headings = Array.prototype.slice.call(bodyEl.querySelectorAll("h1, h2, h3, h4, h5, h6"));
    if (!headings.length) {
      tocNav.innerHTML = "";
      tocAside.hidden = true;
      return;
    }

    var rootUl = document.createElement("ul");
    rootUl.className = "docs-toc__list";
    var stack = [{ level: 0, ul: rootUl }];

    headings.forEach(function (h) {
      var level = parseInt(h.tagName.slice(1), 10);
      while (stack.length > 1 && stack[stack.length - 1].level >= level) {
        stack.pop();
      }
      var parentUl = stack[stack.length - 1].ul;
      var li = document.createElement("li");
      li.className = "docs-toc__item";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "docs-toc__link docs-toc__link--depth-" + level;
      btn.textContent = (h.textContent || "").trim();
      btn.setAttribute("data-toc-target", h.id);
      (function (hid) {
        btn.addEventListener("click", function () {
          scrollToDocHeading(hid);
        });
      })(h.id);
      li.appendChild(btn);
      parentUl.appendChild(li);
      var subUl = document.createElement("ul");
      subUl.className = "docs-toc__list docs-toc__list--nested";
      li.appendChild(subUl);
      stack.push({ level: level, ul: subUl });
    });

    pruneEmptyTocLists(rootUl);
    tocNav.innerHTML = "";
    tocNav.appendChild(rootUl);
    tocAside.hidden = false;

    var links = tocNav.querySelectorAll("button.docs-toc__link");
    var offset = 100;
    function updateActiveHeading() {
      var activeId = null;
      for (var i = headings.length - 1; i >= 0; i -= 1) {
        var top = headings[i].getBoundingClientRect().top;
        if (top <= offset) {
          activeId = headings[i].id;
          break;
        }
      }
      if (!activeId && headings.length) activeId = headings[0].id;
      links.forEach(function (a) {
        a.classList.toggle("docs-toc__link--active", a.getAttribute("data-toc-target") === activeId);
      });
    }

    var ticking = false;
    function onScroll() {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          updateActiveHeading();
          ticking = false;
        });
        ticking = true;
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    updateActiveHeading();
    inPageTocScrollCleanup = function () {
      window.removeEventListener("scroll", onScroll);
    };
  }

  var contributorsState = { data: null, promise: null };

  var CONTRIBUTOR_REPOS = [
    "buddy-compiler/buddy-mlir",
    "RuyiAI-Stack/ruyiai-stack.github.io",
    "RuyiAI-Stack/triton-riscv",
    "RuyiAI-Stack/tilelang-riscv",
    "RuyiAI-Stack/pytorch",
    "RuyiAI-Stack/llvm-project"
  ];

  var CONTRIBUTORS_JSON_URL = "./assets/contributors.json";

  function normalizeContributorUser(user) {
    if (!user || !user.login) return null;
    return {
      login: user.login,
      id: user.id,
      avatar_url: user.avatar_url,
      html_url: user.html_url || "https://github.com/" + user.login
    };
  }

  function fetchRepoMeta(repo) {
    return fetch("https://api.github.com/repos/" + repo, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) {
        if (r.status === 403) return Promise.reject(new Error("rate_limit"));
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      });
  }

  function fetchStandardContributorsForRepo(repo) {
    var all = [];
    function fetchPage(page) {
      return fetch("https://api.github.com/repos/" + repo + "/contributors?per_page=100&anon=1&page=" + page)
        .then(function (r) {
          if (r.status === 403) return Promise.reject(new Error("rate_limit"));
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .then(function (list) {
          if (!Array.isArray(list)) throw new Error("invalid_response");
          if (!list.length) return all;
          all = all.concat(list);
          if (list.length < 100) return all;
          return fetchPage(page + 1);
        });
    }
    return fetchPage(1).then(function (list) {
      return list.map(normalizeContributorUser).filter(Boolean);
    });
  }

  /** fork 仓库：compare 上游与 fork 默认分支，仅统计新增提交作者 */
  function fetchForkContributorsForRepo(repo, meta) {
    var parent = meta.parent;
    if (!parent || !parent.owner) return Promise.resolve([]);
    var parentOwner = parent.owner.login;
    var parentBranch = parent.default_branch || "main";
    var forkBranch = meta.default_branch || "main";
    var contributors = new Map();

    function addFromCommits(commits) {
      commits.forEach(function (commit) {
        [commit.author, commit.committer].forEach(function (user) {
          var c = normalizeContributorUser(user);
          if (!c) return;
          var key = contributorKey(c);
          if (!contributors.has(key)) contributors.set(key, c);
        });
      });
    }

    function comparePage(basehead) {
      return fetch("https://api.github.com/repos/" + repo + "/compare/" + basehead, {
        headers: { Accept: "application/vnd.github+json" }
      })
        .then(function (r) {
          if (r.status === 403) return Promise.reject(new Error("rate_limit"));
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .then(function (data) {
          var commits = data.commits || [];
          addFromCommits(commits);
          if (data.total_commits > commits.length && commits.length > 0) {
            var lastSha = commits[commits.length - 1].sha;
            return comparePage(lastSha + "..." + forkBranch);
          }
          return Array.from(contributors.values());
        });
    }

    return comparePage(parentOwner + ":" + parentBranch + "..." + forkBranch);
  }

  function fetchContributorsForRepo(repo) {
    return fetchRepoMeta(repo).then(function (meta) {
      if (meta.fork && meta.parent) {
        return fetchForkContributorsForRepo(repo, meta);
      }
      return fetchStandardContributorsForRepo(repo);
    });
  }

  function fetchAllContributorsForRepo(repo) {
    return fetchContributorsForRepo(repo);
  }

  function contributorKey(c) {
    if (c.login) return "login:" + String(c.login).toLowerCase();
    if (c.id != null) return "id:" + c.id;
    return "anon:" + (c.avatar_url || "");
  }

  /** 按仓库顺序合并贡献者，login/id 去重，保留首次出现顺序 */
  function mergeContributorsDedup(repoLists) {
    var seen = {};
    var merged = [];
    repoLists.forEach(function (list) {
      (list || []).forEach(function (c) {
        var key = contributorKey(c);
        if (seen[key]) return;
        seen[key] = true;
        merged.push(c);
      });
    });
    return merged;
  }

  function loadContributorsFromStaticJson() {
    return fetch(CONTRIBUTORS_JSON_URL, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(function (payload) {
        if (payload && Array.isArray(payload.contributors)) return payload.contributors;
        if (Array.isArray(payload)) return payload;
        throw new Error("invalid_json");
      });
  }

  /** 逐仓库拉取，单个失败不影响其余仓库 */
  function fetchMergedContributorsFromApi(repos) {
    function fetchRepoAt(idx, acc) {
      if (idx >= repos.length) return Promise.resolve(acc);
      return fetchAllContributorsForRepo(repos[idx])
        .then(function (list) {
          acc.push(list);
          return fetchRepoAt(idx + 1, acc);
        })
        .catch(function () {
          acc.push([]);
          return fetchRepoAt(idx + 1, acc);
        });
    }
    return fetchRepoAt(0, []).then(function (repoLists) {
      var merged = mergeContributorsDedup(repoLists);
      if (!merged.length) {
        return Promise.reject(new Error("all_failed"));
      }
      return merged;
    });
  }

  function fetchMergedContributors(repos) {
    if (contributorsState.data) {
      return Promise.resolve(contributorsState.data);
    }
    if (contributorsState.promise) {
      return contributorsState.promise;
    }
    contributorsState.promise = loadContributorsFromStaticJson()
      .catch(function () {
        return fetchMergedContributorsFromApi(repos);
      })
      .then(function (merged) {
        contributorsState.data = merged;
        contributorsState.promise = null;
        return merged;
      })
      .catch(function (err) {
        contributorsState.promise = null;
        throw err;
      });
    return contributorsState.promise;
  }

  function contributorStatsText(count, lang) {
    if (lang === "en") {
      return "Nothing, not even mountains and seas, can separate people with common goals and ideals. Let's build something meaningful together. Thank you to our " + count + " contributor" + (count === 1 ? "" : "s") + ":";
    }
    return "志合者，不以山海为远。让我们一起做出有意思的事情，感谢 " + count + " 位贡献者：";
  }

  function renderBuddyContributorsGrid(container, contributors) {
    if (!container) return;
    var lang = getCurrentLang();
    var count = contributors ? contributors.length : 0;
    if (!count) {
      container.innerHTML = '<p class="buddy-contributors__status">' +
        (lang === "en" ? "No contributor data available." : "暂无贡献者数据。") +
        "</p>";
      return;
    }
    var html = '<p class="buddy-contributors__summary">' + contributorStatsText(count, lang) + "</p>";
    html += '<div class="buddy-contributors__grid">';
    contributors.forEach(function (c) {
      var login = c.login;
      var profileUrl = c.html_url || (login ? "https://github.com/" + login : "");
      var avatarUrl = c.avatar_url || "";
      var alt = login || "Anonymous contributor";
      if (profileUrl) {
        html += '<a class="buddy-contributors__link" href="' + escapeHtml(profileUrl) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(login || alt) + '">';
        html += '<img class="buddy-contributors__avatar" src="' + escapeHtml(avatarUrl) + '" alt="' + escapeHtml(alt) + '" width="64" height="64" loading="lazy" />';
        html += "</a>";
      } else {
        html += '<span class="buddy-contributors__anon" title="Anonymous contributor">';
        html += '<img class="buddy-contributors__avatar" src="' + escapeHtml(avatarUrl) + '" alt="' + escapeHtml(alt) + '" width="64" height="64" loading="lazy" />';
        html += "</span>";
      }
    });
    html += "</div>";
    container.innerHTML = html;
  }

  function loadBuddyContributors(bodyEl) {
    var container = bodyEl ? bodyEl.querySelector("#buddyContributors") : null;
    if (!container) return;
    var lang = getCurrentLang();
    container.innerHTML = '<p class="buddy-contributors__status">' + (lang === "en" ? "Loading contributors…" : "加载贡献者中…") + "</p>";
    fetchMergedContributors(CONTRIBUTOR_REPOS)
      .then(function (contributors) {
        if (!bodyEl.querySelector("#buddyContributors")) return;
        renderBuddyContributorsGrid(container, contributors);
        refreshInPageToc();
      })
      .catch(function () {
        if (!bodyEl.querySelector("#buddyContributors")) return;
        container.innerHTML = '<p class="buddy-contributors__status buddy-contributors__status--error">' +
          (lang === "en" ? "Unable to load contributors. Please try again later." : "无法加载贡献者列表，请稍后重试。") +
          "</p>";
      });
  }

  function makeLink(item) {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = getCurrentLang() === "en" ? item.titleEn : item.title;
    return link;
  }

  function renderNavigation(items, active) {
    nav.replaceChildren();
    let group;
    for (const item of items) {
      if (group !== item.group) {
        group = item.group;
        const label = document.createElement("strong");
        label.textContent = t("doc." + group);
        nav.append(label);
      }
      const link = makeLink(item);
      if (item === active) link.setAttribute("aria-current", "page");
      nav.append(link);
    }
    const next = document.querySelector(".next");
    const ids = nextSteps[active.id] || [];
    next.hidden = !ids.length;
    next.querySelector("div").replaceChildren(...ids.map(id => makeLink(items.find(item => item.id === id))));
    document.getElementById("docsGroup").textContent = t("doc." + active.group);
    site.setActivePage(active.group === "insights" ? "insights" : document.body.dataset.page);
  }

  function enhanceCode(pre) {
    const code = pre.querySelector("code");
    if (!code) return;
    const language = code.className.match(/language-([\w+-]+)/)?.[1] || t("code.label");
    const panel = document.createElement("figure");
    panel.className = "sample";
    panel.innerHTML = `
      <div class="sample-bar">
        <span>${language}</span>
        <button data-copy aria-label="${t("code.copy")}" title="${t("code.copy")}">${site.icon("copy")}</button>
      </div>`;
    pre.tabIndex = 0;
    pre.replaceWith(panel);
    panel.append(pre);
  }

  function enhanceImage(image) {
    if (image.closest("a")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.zoom = "";
    button.setAttribute("aria-label", t("doc.zoom") + (image.alt ? ": " + image.alt : ""));
    image.replaceWith(button);
    button.append(image);
  }

  function resolveArticleLinks(id) {
    // Some upstream guides use source-tree paths rather than site addresses.
    const repo = "https://github.com/buddy-compiler/buddy-mlir/blob/main/";
    const triton = "https://github.com/RuyiAI-Stack/triton-riscv/blob/main/";
    bodyEl.querySelectorAll("a[href]").forEach(link => {
      const href = link.getAttribute("href");
      if (href.startsWith("#")) {
        const section = document.getElementById(slugifyHeadingId(decodeURIComponent(href.slice(1))))
          || document.getElementById(slugifyHeadingId(link.textContent));
        if (section && bodyEl.contains(section)) {
          link.href = "#" + id + "?section=" + encodeURIComponent(section.id);
          // Reusing the current article fragment does not fire hashchange.
          link.addEventListener("click", event => {
            if (link.href !== location.href || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            scrollToDocHeading(section.id);
          });
        }
      } else if (/^\.\.\/(examples|midend|tools)\//.test(href)) {
        link.href = repo + href.slice(3);
      } else if (href === "../../README.md") {
        link.href = repo + "README.md";
      } else if (href.startsWith("./Ops/")) {
        link.href = repo + "benchmarks/DeepLearning/" + href.slice(2);
      } else if (/^(\.\/)?(triton-san|python\/examples)\//.test(href)) {
        link.href = triton + href.replace(/^\.\//, "");
      } else if (link.origin === "https://www.ruyiai.org" && link.pathname === "/docs.html") {
        link.href = "docs.html" + link.hash;
      }
      if (link.protocol === "https:" && link.origin !== location.origin && !link.querySelector("img")) {
        link.insertAdjacentHTML("beforeend", " " + site.icon("arrow-up-right"));
      }
    });
  }

  function renderArticle(item, md, items) {
    // Normalize space-containing anchors for the Markdown parser, without editing the source.
    const source = md.replace(/\]\(#([^\n)]+)\)/g, (_, id) => "](#" + id.replace(/ /g, "-") + ")");
    bodyEl.innerHTML = parseMarkdown(source);
    const first = bodyEl.firstElementChild;
    const title = document.getElementById("docsTitle");
    if (first?.tagName === "H1" && (blog || item.id === "about" || first.textContent.trim() === title.textContent)) {
      title.textContent = first.textContent;
      first.remove();
    }
    bodyEl.querySelectorAll("h1").forEach(heading => {
      const section = document.createElement("h2");
      section.append(...heading.childNodes);
      heading.replaceWith(section);
    });
    bodyEl.querySelectorAll("pre").forEach(enhanceCode);
    bodyEl.querySelectorAll("table").forEach(table => {
      const container = document.createElement("div");
      container.className = "table-scroll";
      container.tabIndex = 0;
      table.replaceWith(container);
      container.append(table);
    });
    bodyEl.querySelectorAll("img").forEach(enhanceImage);
    refreshInPageToc();
    resolveArticleLinks(item.id);
    if (item.id === "about") loadBuddyContributors(bodyEl);
    if (item.id === "example") bodyEl.querySelector("pre code").textContent = site.example;
    if (item.id === "insights") {
      const talks = document.createElement("ul");
      for (const entry of items) {
        if (entry === item || entry.group !== "insights") continue;
        const row = document.createElement("li");
        row.append(makeLink(entry));
        talks.append(row);
      }
      bodyEl.append(talks);
    }
  }

  let current;
  let revision = 0;
  async function renderDoc() {
    const request = ++revision;
    const lang = getCurrentLang();
    const [hash, query] = location.hash.slice(1).split("?");
    const section = new URLSearchParams(query).get("section");
    try {
      const catalog = await site.getCatalog();
      if (request !== revision) return;
      const items = catalog.filter(item => (item.group === "blog") === blog);
      const item = items.find(entry => entry.id === hash) || items.find(entry => entry.id === defaultDocId);
      if (item.id !== hash) history.replaceState(null, "", "#" + item.id);
      if (current !== item || bodyEl.lang !== lang) {
        current = null;
        bodyEl.lang = lang;
        bodyEl.setAttribute("aria-busy", "true");
        bodyEl.textContent = t("doc.loading");
        refreshInPageToc();
        renderNavigation(items, item);
        const title = lang === "en" ? item.titleEn : item.title;
        document.title = title + " · RuyiAI";
        document.getElementById("docsTitle").textContent = title;
        const desc = document.getElementById("docsDesc");
        desc.textContent = lang === "en" ? item.descEn : item.desc;
        desc.hidden = !(blog || item.id === "example") || !desc.textContent;
        const md = await site.resolveDocMarkdown(item, lang);
        if (request !== revision) return;
        renderArticle(item, md, items);
        current = item;
        bodyEl.setAttribute("aria-busy", "false");
      }
      if (section) scrollToDocHeading(section);
      else window.scrollTo(0, 0);
    } catch (error) {
      if (request !== revision) return;
      current = null;
      bodyEl.setAttribute("aria-busy", "false");
      bodyEl.textContent = t("doc.error");
      console.error(error);
    }
  }

  sidebar.open = !narrow.matches;
  narrow.addEventListener("change", () => { sidebar.open = !narrow.matches; });
  nav.addEventListener("click", event => {
    if (narrow.matches && event.target.closest("a")) sidebar.open = false;
  });
  window.addEventListener("hashchange", () => {
    if (narrow.matches) sidebar.open = false;
    document.querySelector("main").focus({ preventScroll: true });
    renderDoc();
  });
  window.addEventListener("languagechange", renderDoc);
  renderDoc();
})();
