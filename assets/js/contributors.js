import { t, org, loadJSON } from "./site.js";
import { $, link } from "./ui.js";
function renderContributors(wall, roster) {
  const count = roster.contributors.length;
  wall.innerHTML = `<p>${t(
    `志合者，不以山海为远。让我们一起做出有意思的事情，感谢 ${count} 位贡献者：`,
    `Nothing, not even mountains and seas, can separate people with common goals and ideals. Let's build something meaningful together. Thank you to our ${count} contributor${count === 1 ? "" : "s"}:`,
  )}</p>
    <div class="contributors-grid"></div>
    <div class="contributors-source">${link(org, t("RuyiAI 各项目仓库", "RuyiAI repositories"))}<span>${t("名单更新于", "Updated")} ${roster.generatedAt.slice(0, 10)} UTC</span></div>`;
  const grid = $(".contributors-grid", wall);
  for (const { login, avatar_url, html_url } of roster.contributors) {
    const a = document.createElement("a");
    a.href = html_url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = login;
    a.setAttribute("aria-label", login + " · GitHub");

    const img = new Image(64, 64);
    img.alt = login;
    img.loading = "lazy";
    img.onerror = () => {
      a.textContent = login.slice(0, 2).toUpperCase();
    };
    img.src = avatar_url + (avatar_url.includes("?") ? "&" : "?") + "s=96";
    a.append(img);
    grid.append(a);
  }
}
export async function setupContributors() {
  const wall = $("#buddyContributors");
  try {
    const roster = await loadJSON("assets/contributors.json");
    if (!wall.isConnected) return;
    renderContributors(wall, roster);
  } catch {
    wall.innerHTML = link(org, t("在 GitHub 上查看项目", "View projects on GitHub"));
  }
}
