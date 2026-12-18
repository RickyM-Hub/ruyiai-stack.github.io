(function () {
  const page = document.body.dataset.page;
  // The original standalone landing pages now have matching documentation.
  if (!page) {
    const name = location.pathname.split("/").pop().replace(/\.html$/, "");
    const id = name === "community" ? "contributor-guide" : name;
    location.replace("docs.html" + location.search + "#" + id);
    return;
  }

  const t = window.ruyiaiGetText;
  const github = "https://github.com/RuyiAI-Stack";
  const chat = "https://zulip.ruyicommunity.cn/#narrow/channel/4-RuyiAI";
  const logo = '<img class="logo" src="./assets/logo-ruyi-title.svg" alt="RuyiAI" />';
  const header = document.getElementById("masthead");

  function icon(name) {
    return `<svg class="icon icon-${name}" aria-hidden="true"><use href="./assets/icons.svg#${name}"></use></svg>`;
  }

  function external(url, label) {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon("arrow-up-right")}</a>`;
  }

  const community = external("https://ruyisdk.cn/", '<span data-i18n="nav.ruyi"></span>');
  const zulip = external(chat, "Zulip");
  header.innerHTML = `
    <div class="shell header-row">
      <a class="brand" href="./">${logo}</a>
      <button class="nav-toggle" aria-controls="navigation" aria-expanded="false" aria-label="菜单" data-i18n="nav.menu">
        ${icon("menu")}${icon("x")}
      </button>
      <nav id="navigation" aria-label="网站导航" data-i18n="nav.main">
        <a href="./" data-page="index" data-i18n="nav.home"></a>
        <div class="dropdown">
          <button aria-expanded="false" aria-controls="projects"><span data-i18n="nav.projects"></span>${icon("chevron-down")}</button>
          <div class="flyout" id="projects" hidden>
            <a href="docs.html#compiler" data-i18n="nav.compiler"></a>
            <a href="docs.html#operator-lang" data-i18n="nav.operatorLang"></a>
            <a href="docs.html#operator-lib" data-i18n="nav.operatorLib"></a>
          </div>
        </div>
        <a href="docs.html#overview" data-page="docs" data-i18n="nav.docs"></a>
        <a href="blog.html" data-page="blog" data-i18n="nav.blog"></a>
        <a href="docs.html#insights" data-page="insights" data-i18n="nav.insights"></a>
        <div class="dropdown">
          <button aria-expanded="false" aria-controls="community"><span data-i18n="nav.community"></span>${icon("chevron-down")}</button>
          <div class="flyout" id="community" hidden>
            <a href="docs.html#contributor-guide" data-i18n="doc.contributorGuide"></a>
            <a href="docs.html#about" data-i18n="nav.about"></a>
            ${community}${zulip}
          </div>
        </div>
      </nav>
      <div class="header-actions">
        <button data-search aria-label="搜索" data-i18n="nav.search" aria-keyshortcuts="Control+k Meta+k">
          ${icon("search")}<span data-i18n="doc.search"></span><kbd>Ctrl K</kbd>
        </button>
        <button data-language>${icon("languages")}<span data-i18n="nav.language"></span></button>
        <a href="${github}" target="_blank" rel="noopener noreferrer" class="repo-link" aria-label="GitHub">
          ${icon("github")}<span>GitHub ${icon("arrow-up-right")}</span>
        </a>
      </div>
    </div>`;

  document.getElementById("footer").innerHTML = `
    <div class="shell footer-grid">
      <div><a href="./">${logo}</a><p data-i18n="hero.ecosystem"></p></div>
      <div data-get-started>
        <h2 data-i18n="doc.start"></h2>
        <a href="docs.html#install" data-i18n="doc.install"></a>
        <a href="docs.html#example" data-i18n="doc.example"></a>
        <a href="docs.html#tutorial" data-i18n="doc.tutorial"></a>
      </div>
      <div>
        <h2 data-i18n="footer.resources"></h2>
        <a href="docs.html#overview" data-i18n="doc.overview"></a>
        <a href="blog.html" data-i18n="nav.blog"></a>
        <a href="docs.html#contributor-guide" data-i18n="doc.contributorGuide"></a>
      </div>
      <div>
        <h2 data-i18n="footer.projects"></h2>
        <a id="buddyLink" href="https://buddy.ruyiai.org/">Buddy Compiler ${icon("arrow-up-right")}</a>
        ${external(github, "GitHub")}${community}
        <a href="docs.html#about" data-i18n="nav.about"></a>
        ${zulip}
      </div>
    </div>`;

  function setActivePage(name) {
    header.querySelector("[aria-current]")?.removeAttribute("aria-current");
    header.querySelector(`[data-page="${name}"]`).setAttribute("aria-current", "page");
  }

  function expand(button, open) {
    button.setAttribute("aria-expanded", open);
    if (button.closest(".dropdown")) {
      document.getElementById(button.getAttribute("aria-controls")).hidden = !open;
    }
  }

  function closeMenus(keep) {
    header.querySelectorAll('[aria-expanded="true"]').forEach(button => {
      if (!button.parentElement.contains(keep)) expand(button, false);
    });
  }

  header.querySelectorAll("[aria-controls]").forEach(button => {
    button.addEventListener("click", () => expand(button, button.getAttribute("aria-expanded") !== "true"));
  });
  header.querySelector("[data-language]").addEventListener("click", () => {
    window.ruyiaiSetLang(window.ruyiaiLang === "en" ? "zh" : "en");
  });
  document.addEventListener("click", event => {
    closeMenus(event.target.closest("a, .header-actions") ? null : event.target);
  });
  // On touch, wait for click before collapsing a submenu that would move the target.
  document.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible")) closeMenus(event.target);
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const button = header.querySelector('.dropdown [aria-expanded="true"]') || header.querySelector('[aria-expanded="true"]');
    if (button) {
      expand(button, false);
      button.focus();
    }
  });
  matchMedia("(max-width: 960px)").addEventListener("change", () => closeMenus());
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    document.querySelector("main").focus();
    window.scrollTo(0, 0);
  });

  // One source for the homepage, the first example and its search result.
  const example = `<span class="kw">import</span> <span class="hi">torch</span>
<span class="kw">from</span> buddy.compiler.frontend <span class="kw">import</span> <span class="hi">dynamo_compiler</span>

<span class="kw">def</span> <span class="hi">mm</span>(a, b):
    <span class="kw">return</span> torch.matmul(a, b)

a = torch.rand(<span class="num">2048</span>, <span class="num">2048</span>)
b = torch.rand(<span class="num">2048</span>, <span class="num">2048</span>)

compiled_mm = torch.compile(mm, backend=<span class="hi">dynamo_compiler</span>)
y = compiled_mm(a, b)

<span class="kw">print</span>(y)`;
  const code = document.getElementById("codeBlock") || document.createElement("code");
  code.innerHTML = example.split("\n").map((line, i) => `<span class="line" data-n="${i + 1}">${line}</span>`).join("\n");
  document.querySelectorAll("[data-icon]").forEach(el => {
    el.outerHTML = icon(el.dataset.icon);
  });

  const notice = document.createElement("div");
  notice.id = "notice";
  notice.setAttribute("role", "status");
  document.body.append(notice);
  let noticeTimer;
  async function copyCode(button) {
    const text = button.closest("figure").querySelector("code").textContent;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.position = "fixed";
      document.body.append(field);
      field.select();
      copied = document.execCommand("copy");
      field.remove();
      button.focus();
    }
    notice.textContent = t(copied ? "code.copied" : "code.select");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ""; }, 1700);
  }

  const zoom = document.createElement("dialog");
  zoom.id = "zoom";
  zoom.setAttribute("aria-labelledby", "zoomTitle");
  zoom.innerHTML = `
    <form method="dialog">
      <strong id="zoomTitle"></strong>
      <button aria-label="关闭" data-i18n="nav.close">${icon("x")}</button>
    </form>
    <div class="zoom-view" tabindex="0"><img /></div>`;
  document.body.append(zoom);
  document.addEventListener("click", event => {
    const copy = event.target.closest("[data-copy]");
    if (copy) copyCode(copy);
    const image = event.target.closest("[data-zoom]")?.querySelector("img");
    if (image) {
      const enlarged = zoom.querySelector("img");
      enlarged.src = image.currentSrc || image.src;
      enlarged.alt = image.alt || document.title;
      zoom.querySelector("strong").textContent = enlarged.alt;
      zoom.showModal();
      zoom.querySelector(".zoom-view").scrollTo(0, 0);
    }
    if (event.target.matches("dialog")) event.target.close();
  });

  window.addEventListener("languagechange", () => {
    const image = document.getElementById("overviewImg");
    if (image) {
      image.src = window.ruyiaiLang === "en" ? "./assets/ruyiai-overview_en.png" : "./assets/ruyiai-overview.png";
      image.alt = t("hero.overviewImgAlt");
    }
    document.getElementById("buddyLink").search = "?lang=" + window.ruyiaiLang;
  });
  window.ruyiai = { icon, closeMenus, setActivePage, example: code.textContent };
  setActivePage(page);
  window.ruyiaiSetLang(window.ruyiaiLang);
})();
