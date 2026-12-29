import { go, chat, more, en, t, label, projects, introPages, posts } from "./site.js";
import { $, all, modal, sample, esc, link, picture, icon } from "./ui.js";
import { postCards } from "./blog-news.js";
import { slidePath } from "./media.js";
import { communityLinks } from "./navigation.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let eventIndex = 0,
  autoEvents = !reducedMotion.matches;
function mountEvents(root) {
  const slides = all(".event-slide", root),
    tabs = all("[data-event]", root),
    stage = $(".event-stage", root),
    play = $("[data-auto]", root);
  let timer,
    visible = false,
    hover = false,
    touchStart;
  function schedule() {
    clearTimeout(timer);
    const label = autoEvents ? t("暂停轮播", "Pause slideshow") : t("开始轮播", "Play slideshow");
    play.title = label;
    play.setAttribute("aria-label", label);
    play.dataset.auto = String(autoEvents);
    if (autoEvents && visible && !hover && !document.hidden && !modal.open) {
      timer = setTimeout(() => {
        if (!modal.open) show(eventIndex + 1);
      }, 7000);
    }
  }
  function show(index, manual = false) {
    eventIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.inert = i !== eventIndex;
      slide.setAttribute("aria-hidden", String(slide.inert));
      tabs[i].setAttribute("aria-pressed", String(!slide.inert));
    });
    $(".event-index b", root).textContent = String(eventIndex + 1).padStart(2, "0");
    if (manual) {
      autoEvents = false;
      $("[aria-live]", root).textContent = slides[eventIndex].getAttribute("aria-label");
    }
    schedule();
  }
  root.onclick = (e) => {
    const control = e.target.closest("button");
    if (!control) return;
    if (control === play) {
      autoEvents = !autoEvents;
      schedule();
    } else
      show(
        control.hasAttribute("data-event")
          ? Number(control.dataset.event)
          : eventIndex + Number(control.dataset.step),
        true,
      );
  };
  root.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !["ArrowLeft", "ArrowRight"].includes(e.key))
      return;
    e.preventDefault();
    show(eventIndex + (e.key === "ArrowRight" ? 1 : -1), true);
    if (e.target.matches("[data-event]")) tabs[eventIndex].focus({ preventScroll: true });
    if (stage.contains(e.target))
      $(e.target.closest(".event-photo") ? ".event-photo" : ".more", slides[eventIndex]).focus({
        preventScroll: true,
      });
  };
  root.addEventListener("focusin", (e) => {
    if (e.target !== play) {
      autoEvents = false;
      schedule();
    }
  });
  root.onpointerenter = (e) => {
    if (e.pointerType === "mouse") {
      hover = true;
      schedule();
    }
  };
  root.onpointerleave = () => {
    hover = false;
    schedule();
  };
  stage.addEventListener(
    "touchstart",
    (e) => {
      touchStart = e.touches.length === 1 ? e.touches[0] : null;
      clearTimeout(timer);
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (e) => {
      if (touchStart) {
        const last = e.changedTouches[0],
          dx = last.clientX - touchStart.clientX,
          dy = last.clientY - touchStart.clientY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
          if (e.cancelable) e.preventDefault();
          show(eventIndex + (dx < 0 ? 1 : -1), true);
        }
      }
      touchStart = null;
      schedule();
    },
    { passive: false },
  );
  stage.ontouchcancel = () => {
    touchStart = null;
    schedule();
  };
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.at(-1).intersectionRatio >= 0.35;
      schedule();
    },
    { threshold: 0.35 },
  );
  const motion = () => {
    if (reducedMotion.matches) {
      autoEvents = false;
      schedule();
    }
  };
  observer.observe(stage);
  show(eventIndex);
  document.addEventListener("visibilitychange", schedule);
  reducedMotion.addEventListener("change", motion);
  modal.addEventListener("close", schedule);
  return () => {
    observer.disconnect();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", schedule);
    reducedMotion.removeEventListener("change", motion);
    modal.removeEventListener("close", schedule);
  };
}

const summits = [
  [
    "WAIC-2026",
    "WAIC 2026",
    posts["WAIC-2026"].photo,
    "上海 · RISC-V 与 AI 融合发展论坛",
    "Shanghai · RISC-V and AI Integrated Development Forum",
  ],
  [
    "RISC-V-EU-2026",
    "RISC-V Summit Europe 2026",
    slidePath("RISC-V-EU-2026", 1),
    "博洛尼亚 · 面向 RISC-V 的端到端 AI 编译",
    "Bologna · End-to-end AI compilation for RISC-V",
  ],
  [
    "C4ML2024",
    "CGO · C4ML 2024",
    slidePath("C4ML2024", 1),
    "Buddy Compiler：从领域专用语言到领域专用架构",
    "Buddy Compiler: From DSL to DSA",
  ],
];
function carousel() {
  const slides = summits
    .map(([key, name, asset, zh, eng], i) => {
      const caption = t(zh, eng);
      const content = `<div class="event-photo ${i ? "poster" : ""}"><img draggable="false" src="${asset}" alt="${name} · ${caption}"></div>
      <div class="summit-meta"><strong>${name} ${icon("arrow")}</strong><span>${caption}</span></div>`;
      return `<div class="event-slide" role="group" aria-label="${i + 1} / 3 · ${name}" ${i ? 'inert aria-hidden="true"' : ""}>${go(key, content, "more")}</div>`;
    })
    .join("");
  return `<section id="meetings" aria-label="${t("参会回顾", "Conference highlights")}" aria-roledescription="${t("轮播", "carousel")}">
    <div class="event-stage">${slides}</div>
    <div class="photo-overlay"><div class="event-switch"><div class="progress-dots">${summits.map(([, name], i) => `<button data-event="${i}" aria-label="${name}"></button>`).join("")}</div>
      <span class="event-index"><b>01</b> / 03</span>
      <button data-step="-1" aria-label="${t("上一场会议", "Previous event")}">${icon("arrow")}</button>
      <button data-auto><svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/><path d="M7 4l13 8-13 8z"/></svg></button>
      <button data-step="1" aria-label="${t("下一场会议", "Next event")}">${icon("arrow")}</button></div></div>
    <span class="visually-hidden" aria-live="polite"></span></section>`;
}
export function mountCarousel(root) {
  const cleanup = mountEvents(root);
  let hideTimer, touchedIndex;
  // The stage handles swipes before touchend bubbles here. Ignore ordinary scrolling.
  root.addEventListener(
    "touchstart",
    () => {
      touchedIndex = eventIndex;
    },
    { passive: true },
  );
  root.addEventListener(
    "touchend",
    (e) => {
      if (touchedIndex === eventIndex && !e.target.closest("button")) return;
      root.classList.add("show-controls");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => root.classList.remove("show-controls"), 3500);
    },
    { passive: true },
  );
  return () => {
    clearTimeout(hideTimer);
    cleanup();
  };
}
function hero() {
  return `<section class="hero"><div class="spread shell"><div class="copy">
    <div class="eyebrow">${t("RuyiAI 开源生态", "RuyiAI open source ecosystem")}</div>
    <h1>RuyiAI</h1><p class="value">${t("让 AI 运行在 RISC-V 上", "Run AI on RISC-V")}</p>
    <p class="summary">${t("RuyiAI 是面向 RISC-V 的开源 AI 系统软件栈。用它编译和部署 PyTorch 模型，为不同芯片开发高性能算子。", "An open source AI software stack for RISC-V. Compile and deploy PyTorch models and optimize kernels for different processors.")}</p>
    <div class="actions">
      ${go("install", t("快速开始", "Get started") + icon("arrow"), "primary")}
      ${go("docs", icon("book") + t("浏览文档", "Explore docs"), "secondary")}
      ${link(chat, t("参与 RuyiAI 社区讨论", "Join the discussion"), "discuss")}
    </div>
    ${go("home", icon("chart") + t("查看性能实测", "See benchmarks") + icon("down"), "conversation", { section: "results" })}
  </div>${carousel()}</div></section>`;
}
const cli = `buddy-cli \\
  --model qwen3_vl_moe.rax \\
  --prompt "What is RISC-V?"`;
const gemm = `@triton.jit
def matmul(a, b, c, N: tl.constexpr):
    x = tl.arange(0, N)
    i = x[:, None] * N + x[None, :]
    A, B = tl.load(a + i), tl.load(b + i)
    tl.store(c + i, tl.dot(A, B))`;
function workflow(type) {
  if (type === "model")
    return `<div><h3>${t("在 K3 上运行 Qwen3-VL-30B-A3B", "Run Qwen3-VL-30B-A3B on K3")}</h3>
    <p>${t("用 Buddy Compiler 把模型的文本解码器编译成 RAX 文件。将产物部署到进迭时空 K3 后，用 buddy-cli 加载模型并输入提示词。", "Compile the text decoder to a RAX file with Buddy Compiler. Deploy the artifacts to a SpacemiT K3, then pass a prompt to buddy-cli.")}</p>
    ${more("qwen", t("查看编译与部署步骤", "Build and deploy the model"))}</div>${sample("K3 · bash", esc(cli))}`;
  return `<div><h3>${t("编译并运行矩阵乘法", "Compile and run matrix multiplication")}</h3><p>${t("用 Triton-RISCV 或 TileLang-RISCV 描述矩阵分块和乘法，在 RISC-V 上编译执行。先与 PyTorch 的结果对比，再测量算子耗时。", "Describe a matrix tile and its product in Triton-RISCV or TileLang-RISCV. Compile for RISC-V, compare with PyTorch, then measure execution time.")}</p>
    <div class="project-row">${["triton", "tilelang", "trex"].map((k) => more(k, projects[k])).join("")}</div></div>${sample(projects.triton + " · " + t("算子片段", "kernel excerpt"), esc(gemm))}`;
}
export function selectUse(type) {
  for (const b of all("[data-use]")) b.setAttribute("aria-pressed", String(b.dataset.use === type));
  $("#workflow").innerHTML = workflow(type);
}
const speeds = [
  ["短上下文", "Short context", 13.05],
  ["458 tokens", "458 tokens", 11.95],
  ["900 tokens", "900 tokens", 10.78],
];
function chart(rows, max) {
  return `<div class="bars">${rows.map(([zh, eng, value]) => `<div><span>${t(zh, eng)}</span><i><b style="width:${(value / max) * 100}%"></b></i><strong>${value.toFixed(2)}</strong></div>`).join("")}</div>`;
}
function results() {
  return `<section class="wash" id="results"><div class="shell"><div class="eyebrow">${t("性能实测", "Benchmarks")}</div><h2>${t("模型解码有多快，算子优化了多少？", "Decoding speed and kernel performance")}</h2>
  <div class="benchmarks"><section><div class="bench-title">Qwen3-VL-30B-A3B <small>tok/s</small></div>
    <p>${t("进迭时空 K3 · 32 GB · 8 个 A100 核心 · w4g32", "SpacemiT K3 · 32 GB · 8 A100 cores · w4g32")}</p>${chart(speeds, 14)}
    <p>${t("仅测文本解码。三轮交替测试，短上下文下每秒生成 13.05 个 token。", "Text decoding only, measured over three alternating runs. Short prompts reach 13.05 tokens per second.")}</p>${more("qwen", t("测试条件与原始数据", "Method and source"), { section: "measurement" })}</section>
  <section><div class="bench-title">Triton-RISCV <small>${t("加速比 ×", "Speedup ×")}</small></div>
    <p>${t("相对 triton-cpu 的单算子加速比，基线为 1.00。", "Per-kernel speedup over triton-cpu, normalized to 1.00.")}</p>${chart(
      [
        ["matmul", "matmul", 4.16],
        ["mask", "mask", 2.84],
        ["softmax", "softmax", 1.08],
      ],
      4.45,
    )}
    <p>${t("选自《RuyiAI 2026》第 10 页。矩阵乘法达到基线的 4.16 倍，部分算子低于基线。", "Selected results from RuyiAI 2026, slide 10. Matrix multiplication reached 4.16×; some kernels were below baseline.")}</p>${more("RuyiAI2026", t("查看完整算子对比", "See all kernel results"), { slide: 10 })}</section></div></div></section>`;
}
function architecture() {
  const descriptions = [
    ["模型导入与多级优化", "Model import and optimization"],
    ["从 TTIR 到 MLIR", "TTIR to MLIR"],
    ["分块计算与代码生成", "Tiled computation and code generation"],
    ["高性能算子编译与执行", "Kernel compilation and execution"],
  ];
  return `<section class="shell architecture" id="architecture"><div><div class="eyebrow">${t("软件栈架构", "Architecture")}</div><h2>${t("RISC-V 原生 AI 软件栈", "From models to RISC-V")}</h2>
    <p>${t("编译器把模型拆成张量运算。算子前端描述计算方式，后端根据目标芯片的指令扩展生成代码，运行时负责调度执行。", "The compiler lowers models to tensor operations. Kernel frontends describe the computation, backends generate target code, and the runtime schedules execution.")}</p>
    <div class="project-table">${Object.entries(introPages)
      .map(([key, name], i) => go(key, `<b>${name}</b><span>${t(...descriptions[i])}</span>${icon("arrow")}`))
      .join("")}</div></div>
    <div>${picture(`docs/overview/images/overview-2${en ? ".en" : ""}.webp`, t("RuyiAI 软件栈：Triton-RISCV 和 TileLang-RISCV 共用编译基础设施", "RuyiAI stack: Triton-RISCV and TileLang-RISCV share a compiler infrastructure"))}${more("overview", t("了解整体架构", "Explore the architecture"))}</div></section>`;
}
export function landing() {
  return (
    hero() +
    `<section id="usage" class="shell usage"><div class="use-top"><div><div class="eyebrow">${t("开始使用", "Get started")}</div>
    <h2>${t("在 RISC-V 上运行模型与算子", "Run models and kernels on RISC-V")}</h2></div>
    <div class="use-tabs"><button data-use="model" aria-pressed="true">${t("端到端推理", "End-to-end inference")}</button><button data-use="kernels" aria-pressed="false">${t("高性能算子编译执行", "Compile and run kernels")}</button></div></div>
    <div id="workflow" class="twocol">${workflow("model")}</div></section>` +
    results() +
    architecture() +
    `<section class="shell headlines"><div class="use-top"><h2>${label("news")}</h2>${more("news", t("查看全部", "View all"))}</div>${postCards(["pytorch-riscv-ci", "coscon-26", "compass"])}</section>
    <section class="shell join"><div><div class="eyebrow">${t("社区与合作", "Community")}</div><h2>${t("和开发者一起解决实际问题", "Work with the community")}</h2><p>${t("分享你的硬件平台、编译命令和测试结果，和项目团队一起改进模型部署与算子性能。", "Share your hardware, build commands and test results with the teams working on models and kernels.")}</p></div><nav>${communityLinks()}</nav></section>`
  );
}
