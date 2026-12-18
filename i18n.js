(function () {
  const STORAGE_KEY = "ruyiai-lang";
  const messages = {
    "nav.skip": ["跳到正文", "Skip to content"],
    "nav.main": ["网站导航", "Site navigation"],
    "nav.menu": ["菜单", "Menu"],
    "nav.home": ["首页", "Home"],
    "nav.projects": ["项目", "Projects"],
    "nav.docs": ["文档", "Docs"],
    "nav.blog": ["博客", "Blog"],
    "nav.insights": ["洞察", "Insights"],
    "nav.community": ["社区", "Community"],
    "nav.ruyi": ["如意社区", "Ruyi community"],
    "nav.about": ["关于", "About"],
    "nav.language": ["English", "中文"],
    "nav.close": ["关闭", "Close"],
    "nav.search": ["搜索", "Search"],
    "nav.compiler": ["RuyiAI 编译器", "RuyiAI Compiler"],
    "nav.compilerDesc": [
      "基于 Buddy Compiler 与 MLIR，将 PyTorch 模型编译到 RISC-V。",
      "Compile PyTorch models for RISC-V with Buddy Compiler and MLIR."
    ],
    "nav.operatorLang": ["算子编程语言", "Operator languages"],
    "nav.operatorLangDesc": [
      "使用 Triton 和 TileLang，为 RISC-V 编写高性能算子。",
      "Write RISC-V kernels with Triton and TileLang."
    ],
    "nav.operatorLib": ["算子库", "Operator libraries"],
    "nav.operatorLibDesc": [
      "针对不同的 RISC-V 硬件，选择适用的 BLAS 和深度学习算子。",
      "Choose BLAS and deep learning kernels for your RISC-V hardware."
    ],
    "hero.ecosystem": ["RuyiAI 开源生态", "RuyiAI open source ecosystem"],
    "hero.subtitle": ["<span>面向 RISC-V 架构的</span><span>人工智能系统软件栈</span>", "An AI software stack for RISC-V"],
    "hero.intro": [
      "使用 Buddy Compiler 编译 PyTorch 模型，通过 Triton 和 TileLang 开发高性能算子。",
      "Compile PyTorch models with Buddy Compiler and build high-performance kernels with Triton and TileLang."
    ],
    "hero.install": ["安装 RuyiAI", "Install RuyiAI"],
    "hero.discussion": ["参与社区讨论", "Join the discussion"],
    "hero.matmul": ["PyTorch 矩阵乘法", "PyTorch matrix multiplication"],
    "hero.example": ["查看示例", "View example"],
    "hero.components": ["核心组件", "Core components"],
    "hero.repos": ["查看仓库", "Repositories"],
    "hero.overview": ["项目架构", "Architecture"],
    "hero.overviewDesc": [
      "从模型与算子到 RISC-V 后端，查看软件栈各层如何协作。",
      "See how the stack connects models and operators to RISC-V backends."
    ],
    "hero.read": ["阅读架构文档", "Read the architecture docs"],
    "hero.zoom": ["放大架构图", "Enlarge diagram"],
    "hero.overviewImgAlt": ["RuyiAI 架构概览", "RuyiAI architecture overview"],
    "hero.docs": ["所有文档", "All documentation"],
    "footer.resources": ["开发者资源", "Developer resources"],
    "footer.projects": ["项目链接", "Project links"],
    "doc.toc": ["文档目录", "Documentation menu"],
    "blog.toc": ["博客目录", "Blog posts"],
    "doc.onThisPage": ["本文目录", "On this page"],
    "doc.next": ["下一步", "Next steps"],
    "doc.start": ["开始使用", "Get started"],
    "doc.reference": ["技术文档", "Technical docs"],
    "doc.resources": ["资料与贡献", "Resources & contribution"],
    "doc.insights": ["洞察", "Insights"],
    "doc.blog": ["博客", "Blog"],
    "doc.install": ["安装方式", "Install"],
    "doc.example": ["第一个示例", "First example"],
    "doc.tutorial": ["使用教程", "Tutorial"],
    "doc.overview": ["总览", "Overview"],
    "doc.contributorGuide": ["贡献与合作指引", "Contribution and Collaboration Guide"],
    "doc.zoom": ["放大图片", "Enlarge image"],
    "doc.loading": ["加载中…", "Loading…"],
    "doc.error": ["无法加载文档，请刷新页面重试。", "Unable to load this page. Please try again."],
    "doc.search": ["搜索文档", "Search docs"],
    "search.placeholder": ["例如：安装、MLIR、RVV", "e.g. install, MLIR, RVV"],
    "search.empty": ["没有匹配的文档。", "No matching documentation."],
    "code.label": ["代码", "Code"],
    "code.copy": ["复制", "Copy"],
    "code.copied": ["代码已复制", "Code copied"],
    "code.select": ["请选择代码后复制", "Select the code to copy it"]
  };

  function getText(key) {
    return messages[key]?.[window.ruyiaiLang === "en" ? 1 : 0] || key;
  }

  // Also covers links inserted later by the article renderer and search.
  function carryLanguage(event) {
    const link = event.target.closest("a[href]");
    if (event.defaultPrevented || link?.origin !== location.origin) return;
    const url = new URL(link.href);
    url.searchParams.set("lang", window.ruyiaiLang);
    link.href = url.href;
  }

  function setLang(lang) {
    if (lang !== "zh" && lang !== "en") return;
    window.ruyiaiLang = lang;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    const url = new URL(location.href);
    let useQuery = url.searchParams.has("lang");
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      useQuery = true;
      document.addEventListener("click", carryLanguage);
    }
    if (useQuery && url.searchParams.get("lang") !== lang) {
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url);
    }
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const text = getText(el.dataset.i18n);
      if (el.hasAttribute("aria-label")) el.setAttribute("aria-label", text);
      else if (el.tagName === "INPUT") el.placeholder = text;
      else el.textContent = text;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(el => {
      el.innerHTML = getText(el.dataset.i18nHtml);
    });
    window.dispatchEvent(new CustomEvent("languagechange", { detail: { lang } }));
  }

  let lang = new URLSearchParams(location.search).get("lang");
  if (lang !== "zh" && lang !== "en") {
    try {
      lang = localStorage.getItem(STORAGE_KEY);
    } catch {
      lang = "zh";
    }
  }
  window.ruyiaiLang = lang === "en" ? "en" : "zh";
  window.ruyiaiSetLang = setLang;
  window.ruyiaiGetText = getText;
})();
