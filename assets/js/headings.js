export function slugifyHeadingId(text) {
  let s = String(text || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u4e00-\u9fff_-]+/g, "");
  if (!s) s = "section";
  if (s.length > 80) s = s.slice(0, 80);
  return s;
}

const namedSections = {
  qwen: [[/解码速度与测试条件|Decode speed and methodology/i, "measurement"]],
  install: [
    [/验证安装/i, "verify"],
    [/导入 DeepSeek|import deepseek/i, "import-model"],
  ],
  "pytorch-riscv-ci": [
    [/如何验证新硬件|positioning and goals/i, "goals"],
    [/测试环境与任务调度|risc-v runners/i, "runners"],
    [/后续规划|next steps/i, "next-steps"],
    [/联系我们|contact us/i, "contact"],
    [/参考链接|related links/i, "links"],
  ],
  tutorial: [
    [/工具链|toolchain/i, "build"],
    [/RAX/i, "rax"],
    [/buddy-cli|执行推理|run inference/i, "inference"],
  ],
  "contributor-guide": [
    [/开展.*合作|collaborate with us/i, "collaborate"],
    [/学生实习|student internship/i, "internships"],
  ],
  "ime-dialect": [
    [/^(文件结构|file structure)$/i, "file-structure"],
    [/^(简介|introduction)$/i, "introduction"],
    [/^(快速开始|quick start)$/i, "quick-start"],
    [/^(参考资料|reference)$/i, "reference"],
  ],
};

export function prepareHeadings(body, item) {
  const headings = [];
  const first = body.firstElementChild;
  const title = { id: "docsTitle" };
  const aliases = new Map([[title.id, title]]);
  function removeTitle(heading) {
    aliases.set(slugifyHeadingId(heading.textContent), title);
    heading.remove();
  }
  if (first?.matches("h1") || (first?.matches("h2") && item.title.includes(first.textContent.trim()))) {
    removeTitle(first);
  }
  const subtitle = body.firstElementChild;
  if ((item.id === "WAIC-2026" || item.slides) && subtitle?.matches("h2")) removeTitle(subtitle);
  if (
    item.id === "tutorial" &&
    subtitle?.matches("h2") &&
    /端到端推理|end-to-end (model )?inference/i.test(subtitle.textContent)
  ) {
    removeTitle(subtitle);
  }
  // Some destinations are paragraphs rather than headings in one or both sources.
  function paragraphAnchor(id, phrase) {
    const target = [...body.querySelectorAll("p")].find((p) => p.textContent.includes(phrase));
    if (!target) return;
    target.id = id;
    aliases.set(id, target);
  }
  if (item.id === "tutorial") paragraphAnchor("weights", "--local-model");
  if (item.id === "install") paragraphAnchor("verify", "After installation, verify");
  body.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((heading, i) => {
    const label = heading.textContent.trim();
    const level = item.id === "tutorial" ? 2 : Math.max(2, Number(heading.tagName[1]));
    const node = document.createElement("h" + level);
    node.append(...heading.childNodes);
    const anchor = namedSections[item.id]?.find(([pattern]) => pattern.test(label))?.[1];
    const part = "part-" + (i + 1);
    node.id = anchor || heading.id || part;
    heading.replaceWith(node);
    const slug = slugifyHeadingId(label);
    let key = slug,
      n = 0;
    while (aliases.has(key)) key = slug + "-" + ++n;
    aliases.set(key, node);
    aliases.set(part, node);
    aliases.set(node.id, node);
    for (const span of node.querySelectorAll("span[id]")) aliases.set(span.id, node);
    if (level <= 3) headings.push({ node, label, level });
  });
  for (const [oldId, label] of Object.entries(item.sectionAliases || {})) {
    const target = aliases.get(label) || aliases.get(slugifyHeadingId(label));
    if (target) aliases.set(oldId, target);
  }
  return { aliases, headings };
}
