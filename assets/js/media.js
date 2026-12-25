import { page, params, t, label, posts, go } from "./site.js";
import { $, all, canvas, esc, link, icon, picture } from "./ui.js";

export const slidePath = (id, n) => `assets/slides/${id.toLowerCase()}/${n}.webp`;
export function deck(key, number) {
  const slides = posts[key].slides;
  const n = Number.isInteger(number) && number >= 1 && number <= slides ? number : 1;
  return `<section class="deck">${picture(slidePath(key, n), `${label(key)} · ${n} / ${slides}`)}${slides === 1 ? "" : `<div><button data-slide="${n - 1}" ${n === 1 ? "disabled" : ""}>← ${t("上一页", "Previous")}</button><span aria-live="polite">${n} / ${slides}</span><button data-slide="${n + 1}" ${n === slides ? "disabled" : ""}>${t("下一页", "Next")} →</button></div>`}</section>`;
}
canvas.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-slide]");
  if (!btn) return;
  const n = Number(btn.dataset.slide);
  params.set("slide", n);
  history.replaceState(null, "", "#" + params);
  const root = btn.closest(".deck"),
    slides = posts[page].slides;
  const [prev, next] = all("[data-slide]", root);
  const count = `${n} / ${slides}`;
  $(".picture", root).outerHTML = picture(slidePath(page, n), `${label(page)} · ${count}`);
  $("[aria-live]", root).textContent = count;
  prev.dataset.slide = n - 1;
  next.dataset.slide = n + 1;
  prev.disabled = n === 1;
  next.disabled = n === slides;
  if (btn.disabled) (btn === prev ? next : prev).focus({ preventScroll: true });
});

export function attachment({ pdf, size, filename = "" }, title, url = pdf) {
  const amount = size >= 1000000 ? (size / 1000000).toFixed(1) + " MB" : Math.ceil(size / 1000) + " KB";
  return `<div class="attachment">${icon("file")}<div><strong>${esc(title)}</strong>
    <small>PDF · ${amount} · ${link(url, t("查看原件", "View source"))}</small></div>
    <a data-download href="${esc(pdf)}" download="${esc(filename)}" aria-label="${t("下载 PDF", "Download PDF")} · ${esc(title)}">${icon("save")}${t("下载 PDF", "Download PDF")}</a></div>`;
}
export function talk(url) {
  const id = new URL(url).searchParams.get("v"),
    recording = posts[page].recordings[id];
  if (!recording) return link(url, t("观看演讲", "Watch the talk"));
  const { poster, title, source } = recording;
  const action = t("播放演讲", "Play talk");
  return `<section class="recording"><div class="player">
   <button class="replay" data-talk="${id}" aria-label="${action} · ${title}"><img src="${poster}" alt="" width="1440" height="810" loading="lazy"><span>${action}</span></button></div>
   ${link(url, t("在 YouTube 观看", "Watch on YouTube"), "watch-source")}
   ${attachment(recording, title + " · " + t("演讲幻灯片", "Talk slides"), source)}</section>`;
}
canvas.addEventListener("click", (e) => {
  const button = e.target.closest("[data-talk]");
  if (!button) return;
  const active = $(".player iframe");
  if (active) {
    active.previousElementSibling.hidden = false;
    active.remove();
  }
  const frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.talk}?autoplay=1&playsinline=1`;
  frame.title = button.getAttribute("aria-label");
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  button.hidden = true;
  button.after(frame);
  frame.focus({ preventScroll: true });
});
export function ciDemo() {
  const title = t("PyTorch 真机测试流程示意", "PyTorch hardware testing walkthrough");
  return `<figure class="story-video"><video controls playsinline preload="none" poster="${posts[page].poster}" src="assets/media/pytorch-ci.webm" aria-label="${title}" aria-describedby="ci-caption"></video>
    <figcaption id="ci-caption">${t(
      "流程示意 · 16 秒，无声。同一份 PyTorch 安装包分发到多台 RISC-V 设备，各自运行分配的测试，最后汇总日志。",
      "Illustration · 16 seconds, silent. One PyTorch wheel goes to multiple RISC-V boards. Each runs a shard of the tests before the logs are collected.",
    )}</figcaption></figure>`;
}
export function storyImage(key, caption, source = "", style = "") {
  return `<figure class="story-image ${style}">${picture(key, caption)}<figcaption>${esc(caption)}${source ? " · " + source : ""}</figcaption></figure>`;
}
export const credit = (p) => (p.credit ? link(p.creditUrl || p.url, p.credit) : "");
export function illustration(p) {
  if (!p.figure) return "";
  const caption = t(...p.figure);
  if (p.slide)
    return storyImage(
      slidePath("RuyiAI2026", p.slide),
      caption,
      go("RuyiAI2026", t(`技术报告第 ${p.slide} 页`, `Technical report, p. ${p.slide}`), "", {
        slide: p.slide,
      }),
    );
  const source = p.paper ? link(p.paper, t("原论文图 2 · PDF", "Figure 2 in the paper · PDF")) : credit(p);
  return storyImage(p.illustration, caption, source);
}
