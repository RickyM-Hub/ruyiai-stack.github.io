import { t, go, more, href, params, chat, forum, projects, label, loadJSON } from "./site.js";
import { link, icon, esc } from "./ui.js";

export let people = {},
  teams = [],
  meetings = [];
export let sampleSchedule;
export async function loadGroups() {
  if (!teams.length) ({ people, teams } = await loadJSON("community/working-groups/teams.json"));
}
export async function loadMeetings() {
  if (sampleSchedule !== undefined) return;
  const data = await loadJSON("community/meetings/schedule.json");
  const sample = Array.isArray(data);
  const rows = sample ? data : data.version === 1 && data.meetings;
  if (!Array.isArray(rows) || rows.some((row) => !row.date || !Array.isArray(row.title))) {
    throw new Error("Invalid meeting schedule");
  }
  meetings = rows;
  sampleSchedule = sample;
}
function profile([id, person]) {
  const initials = person.name[1]
    .split(" ")
    .map((w) => w[0])
    .join("");
  return `<article id="${id}"><header><span aria-hidden="true">${initials}</span><div>
    <h3>${link(person.url, t(...person.name))}</h3><small>${t(...person.focus)}</small></div></header><p>${t(...person.bio)}</p></article>`;
}
function workingGroup({ key, members, repo, work }) {
  const roster = members.map((id) => go("groups", t(...people[id].name), "", { section: id })).join("");
  return `<section><header><h3>${projects[key]} ${t("工作组", "working group")}</h3>
    <div class="roster">${roster || t("联系渠道 · RuyiAI 社区", "Contact · RuyiAI community")}</div></header>
    <div><p>${t(...work)}</p><nav>${link(chat, t("加入讨论", "Join the discussion"))}${repo ? link(repo + "/issues", t("查看协作任务", "Browse issues")) : link(forum, t("在论坛交流", "Community forum"))}</nav></div></section>`;
}
const communityHead = (key) =>
  `<header class="section-intro"><div class="crumb">${go("home", "RuyiAI")} / ${t("社区与合作", "Community")}</div><h1>${label(key)}</h1></header>`;
export function groupsPage() {
  return `<div class="shell destination groups">${communityHead("groups")}
    <section class="core"><h2>${t("RuyiAI 核心团队与社区贡献者", "RuyiAI core team and contributors")}</h2>
      <p>${t("张洪滨带领中国科学院软件研究所智能软件研究中心的 RuyiAI 团队，与社区开发者共同推进框架适配、编译优化和硬件验证。以下是部分参与者和他们的工作。", "Hongbin Zhang leads the RuyiAI team at the Intelligent Software Research Center, Institute of Software, Chinese Academy of Sciences. Meet some of the people working across frameworks, compilers, hardware testing and the community.")}</p>
      <div class="people">${Object.entries(people).map(profile).join("")}</div></section>
    <div class="use-top"><h2>${t("项目工作组", "Project working groups")}</h2>${more("calendar", label("calendar"))}</div>
    <div class="team-grid">${teams.map(workingGroup).join("")}</div>
    <section class="join-guide"><h2>${t("怎样加入工作组？", "How do I join?")}</h2>
    <ol><li>${t("在社区频道介绍自己，写明感兴趣的工作组、可用的硬件和想解决的问题。", "Introduce yourself in the community channel with the group, hardware and problem you have in mind.")}</li>
      <li>${t("在已有的 Issue 下留言，或发起新话题，与维护者确认分工和验证方式。", "Reply to an issue or start a topic to agree on responsibilities and tests with maintainers.")}</li>
      <li>${t("分享复现步骤、代码或测试结果，邀请其他成员复核。", "Share reproduction steps, code or test results for others to review.")}</li></ol>
    <div>${link(chat, t("加入 RuyiAI 频道", "Join the RuyiAI channel"))}${more("contributor-guide", label("contributor-guide"))}</div></section>
  </div>`;
}

export function meetingTime({ date, last, endDate, allDay, time }) {
  const end = endDate || last;
  if (!end || end === date) return allDay ? t("全天", "All day") : time;
  if (allDay) return `${date} – ${end} · ${t("全天", "All day")}`;
  const [startTime, endTime] = time.split("–");
  return `${date} ${startTime} – ${end} ${endTime}`;
}

function meetingLink(url, text) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (["https:", "http:"].includes(parsed.protocol) && !parsed.username && !parsed.password)
      return link(parsed.href, text);
  } catch {
    // An invalid optional link should not hide the rest of the meeting.
  }
  return "";
}

function entry(row, i) {
  const { access, team, title, details, location, meetingNumber, meetingUrl, appLink, links = [] } = row;
  const tag = ["Open", "Invited"].includes(access) ? `<b class="tag ${access}">${access}</b>` : "";
  const actions = [
    meetingLink(meetingUrl, t("加入会议", "Join meeting")),
    meetingLink(appLink, t("飞书日程", "Feishu event")),
    ...links.map((url, n) => meetingLink(url, `${t("资料", "Resource")} ${n + 1}`)),
  ].join("");
  const notes = [
    details && t(...details),
    row.durationMinutes && t(`时长：${row.durationMinutes} 分钟`, `Duration: ${row.durationMinutes} min`),
    location,
    meetingNumber && t("会议号：", "Meeting ID: ") + meetingNumber,
  ];
  if (access === "Open") notes.push(t("公开讨论，所有社区成员均可参加。", "Open to all community members."));
  if (access === "Invited") notes.push(t("定向邀请，仅限受邀成员参加。", "For invited participants only."));
  return `<details ${!i ? "open" : ""}><summary><span class="meeting-time">${esc(meetingTime(row))}${tag}</span>
    <strong>${esc(t(...title))} ${icon("down")}</strong>${team ? `<small>${esc(team)}</small>` : ""}</summary>
    ${notes
      .filter(Boolean)
      .map((note) => `<p>${esc(note)}</p>`)
      .join("")}
    ${actions ? `<div class="meeting-links">${actions}</div>` : ""}</details>`;
}

export function calendar() {
  const iso = (d) => d.toISOString().slice(0, 10);
  const today = iso(new Date(Date.now() + 8 * 3600000));
  const raw = params.get("date") || "";
  const valid =
    /^[1-9]\d{3}-\d{2}-\d{2}$/.test(raw) && Number.isFinite(Date.parse(raw)) && iso(new Date(raw)) === raw;
  const selected = valid ? raw : today,
    [year, month, day] = selected.split("-").map(Number);
  const access =
    sampleSchedule && ["Open", "Invited"].includes(params.get("access")) ? params.get("access") : "";
  const first = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const length = (offset) => new Date(Date.UTC(year, month + offset, 0)).getUTCDate();
  const shift = (offset) => iso(new Date(Date.UTC(year, month - 1 + offset, Math.min(day, length(offset)))));
  const here = (date) => ({ date, access });
  const format = (date, options) =>
    new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
  const title = t(`${year} 年 ${month} 月`, format(selected, { year: "numeric", month: "long" }));
  const days = t(
    ["一", "二", "三", "四", "五", "六", "日"],
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  );
  const items = meetings.filter((row) => !access || row.access === access);
  const onDate = (date) => items.filter((row) => row.date <= date && date <= (row.last || row.date));
  const agenda = onDate(selected);
  const cells = Array.from({ length: length(0) }, (_, i) => {
    const date = selected.slice(0, 8) + String(i + 1).padStart(2, "0");
    const dots = [
      ...new Set(
        onDate(date).map((row) => (sampleSchedule && row.access === "Invited" ? "Invited" : "Open")),
      ),
    ];
    const dayLabel =
      date + (dots.length ? " · " + (sampleSchedule ? dots.join(", ") : label("calendar")) : "");
    return `<a href="${esc(href("calendar", { ...here(date), section: "agenda" }))}" aria-label="${dayLabel}" class="${date === today ? "today" : ""}" ${date === selected ? 'aria-current="date"' : ""}><span>${i + 1}</span><small>${dots.map((tag) => `<i class="${tag}"></i>`).join("")}</small></a>`;
  }).join("");
  const example = { date: "2026-12-21" };
  const note = sampleSchedule
    ? t(
        "以下为示例日程，非正式会议通知。时间为北京时间（UTC+8）。",
        "Sample schedule, not an official meeting notice. Times are shown in Beijing time (UTC+8).",
      ) + go("calendar", t("查看示例日", "Example day"), "", example)
    : t("时间为北京时间（UTC+8）。", "Times are shown in Beijing time (UTC+8).");
  const next = items
    .map((row) => row.date)
    .filter((date) => date > selected)
    .sort()[0];
  const suggestion = access
    ? more("calendar", t("清除筛选", "Clear filter"), { date: selected })
    : sampleSchedule
      ? more("calendar", t("查看示例日程", "View sample schedule"), example)
      : next
        ? more("calendar", t("查看下一场日程", "Next event"), { date: next, section: "agenda" })
        : "";
  return `<div class="shell destination calendar">${communityHead("calendar")}
    <div class="schedule-note">${note}</div>
    <div class="calendar-body"><section class="month">
      <header><h2>${title}</h2><nav>${go("calendar", t("今天", "Today"), "today-link", here(today))}
        ${go("calendar", `<span class="visually-hidden">${t("上个月", "Previous month")}</span>` + icon("arrow"), "month-prev", here(shift(-1)))}
        ${go("calendar", `<span class="visually-hidden">${t("下个月", "Next month")}</span>` + icon("arrow"), "month-next", here(shift(1)))}</nav></header>
      <div class="dates">${days.map((d) => `<b>${d}</b>`).join("")}${"<span></span>".repeat(first)}${cells}</div>
      ${sampleSchedule ? `<nav class="access">${["", "Open", "Invited"].map((tag) => go("calendar", tag ? `<i class="${tag}"></i>` + tag : t("全部", "All"), tag === access ? "chosen" : "", { date: selected, access: tag, section: "agenda" })).join("")}</nav>` : ""}
    </section><section id="agenda"><div class="eyebrow">${t("当日日程", "Daily agenda")}</div>
      <h2>${t(`${month} 月 ${day} 日 · 星期${days[(first + day - 1) % 7]}`, format(selected, { month: "short", day: "numeric", weekday: "long" }))}</h2>
      ${agenda.map(entry).join("") || `<div class="no-meeting"><p>${t("当天暂无符合条件的会议。", "No matching meetings on this date.")}</p>${suggestion}</div>`}
    </section></div><div class="project-row">${more("groups", t("了解工作组", "Explore working groups"))}${link(chat, t("前往社区频道", "Community chat"))}</div>
  </div>`;
}
