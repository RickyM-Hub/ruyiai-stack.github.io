# RuyiAI 开发者网站

[RuyiAI 网站](https://www.ruyiai.org/) 由 GitHub Pages 托管。页面使用原生 HTML、CSS 和 JavaScript，正文使用 Markdown，无需构建。

## 本地运行

在仓库根目录启动 HTTP 服务：

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 <http://127.0.0.1:8000/>。页面通过 HTTP 加载模块、目录和正文，直接打开本地 HTML 文件无法加载这些内容。

## 内容目录

| 内容                                   | 路径                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| 总览与项目介绍                         | `docs/overview/`、`docs/projects/`                                             |
| 安装与使用教程                         | `docs/install/`、`docs/tutorial/`                                              |
| 编译器、算子语言、算子库与运行时       | `docs/compiler/`、`docs/operator-lang/`、`docs/operator-lib/`、`docs/runtime/` |
| 关于项目与贡献指南                     | `docs/about/`、`docs/contributor-guide/`                                       |
| 动态：版本发布、技术报告、社区公告     | `blog-news/news/`                                                              |
| 博客：实现方法、调试与测试实践         | `blog-news/blog/`                                                              |
| 事件：大会、论坛、演讲、海报与活动回顾 | `blog-news/events/`                                                            |
| 洞察：已正式发表的会议论文             | `blog-news/insights/`                                                          |
| 工作组、日程与开源之夏                 | `community/working-groups/`、`community/meetings/`、`community/ospp/`          |

## 发布文档和文章

1. 在相应模块中添加中英文 Markdown 文件。技术文档使用 `topic.md` 和 `topic.en.md`。博客与新闻每篇文章使用一个独立目录，例如 `blog-news/blog/triton-on-riscv/` 中的 `index.md` 和 `index.en.md`。
2. 在 `search.json` 中添加一条记录。目录、上下篇导航、文章列表与搜索共用这份数据。文档按分组内的顺序排列，文章从新到旧排列。
3. 检查中英文页面、文内链接、图片和手机布局。通过 Pull Request 提交正文、配图及目录变更。

新增目录和资源文件使用小写英文，单词用连字符分隔。`id` 是对外链接的稳定标识，移动文件时只更新 `markdownUrl`。标题和摘要按中文、英文的顺序填写。例如：

```json
{
  "id": "install",
  "group": "start",
  "title": ["安装工具链", "Install the toolchain"],
  "markdownUrl": "docs/install/install.md"
}
```

- 文档分组包括 `intro`、`start`、`compiler`、`triton`、`tilelang`、`trex`、`topics` 和 `community`。项目简介使用 `intro-` 加项目 ID。修改已有章节标题时，在 `sectionAliases` 中将旧锚点映射到新标题。
- 文章的 `group` 与所属分类目录同名。参照同类记录填写 `date`、`tag`、`summary`、作者和封面信息。会议论文应注明作者、发表会议和原文链接。
- 当前版直接读取 Markdown，例如代码规范只需维护 `docs/contributor-guide/code-style.md` 及其英文版。早期快照通过 `archiveUrl` 指向模块内的 `archive/`，中英文内容与当前版相同时复用相同来源。

### 图片与附件

技术文档的图片放在模块内的 `images/`，文章配图放在该文章目录内的 `images/`。有图片时再创建目录。中英文共用同一张图；图中文字需要翻译时，英文版使用 `.en` 后缀，例如 `overview-2.en.webp`。

Markdown 图片和文内链接以当前 Markdown 文件为基准，方便在 GitHub 和网站上直接阅读。例如在 `docs/overview/overview.md` 中使用：

```markdown
![RuyiAI 系统软件栈总体架构](./images/overview-2.webp)
```

公共图片、字体、幻灯片和媒体分别放在 `assets/images/`、`assets/fonts/`、`assets/slides/` 和 `assets/media/`。`search.json` 中的资源路径以仓库根目录为基准。已发布的 PDF 保留原地址，例如欧洲峰会海报 `docs/insights/RISC-V_EU_2026.pdf`，避免旧链接失效。幻灯片按页码保存为 `assets/slides/<小写文章 ID>/1.webp` 等文件。

## 社区与网站维护

- `community/working-groups/teams.json` 维护成员与工作组。日历和搜索共用 `community/meetings/schedule.json`，按北京时间展示。旧版数组是示例；首次同步会用正式数据替换示例。
- 开源之夏按年份维护，例如 `community/ospp/2026/projects.json`。添加新年度时，在 `assets/js/ospp.js` 的 `osppYears` 中按年份降序登记。
- 贡献者名单由 `.github/workflows/update-contributors.yml` 调用 `scripts/generate-contributors.js` 更新到 `assets/contributors.json`。
- 页面入口为 `index.html`、`docs.html`、`blog-news.html` 和 `community.html`。页面模块和样式位于 `assets/js/` 与 `assets/css/`。保留旧入口和章节链接，例如 `docs.html#install?section=overview`、`blog.html#triton-on-riscv`。
- 提交前运行 `autocorrect --lint`、`pre-commit run --all-files` 和 `git diff --check`。提交说明使用 `[模块] 英文描述.`，例如 `[Docs] Update the installation guide.`。

## 网站检查与 GitHub Pages

1. 在自己的 Fork 打开 **Actions** 并启用工作流。推送分支或创建 PR 后，查看 **Website tests**。它使用 Chromium、Firefox 和 WebKit，检查中英文页面、站内链接、搜索、语言切换和日历，并在 320、390、430、768、1024、1366、1920 像素宽度下截图。运行记录的 **Artifacts** 保留截图和 `report.json` 14 天。PR 检查使用离线日历测试，不需要飞书凭据。
2. 在 **Settings → Pages** 选择 **GitHub Actions**。Fork 保持自定义域名为空。在 **Settings → Secrets and variables → Actions → Variables** 新增仓库变量 `PAGES_BRANCH`，值为要部署的分支名（例如 `feature/refresh-developer-site` 或 `main`）。在 **Settings → Environments → github-pages** 确认该分支允许部署。未设置变量时只测试。
3. 推送到指定分支，或在 **Deploy Pages → Run workflow** 选择该分支。部署流程复用网站测试，检查通过后仅发布网站资源。打开部署记录中的 URL，用真机验收。`before` 和 `live` 报告分别来自本地子路径和线上站点，可对照同名截图。部署后会核对版本和日程；线上检查失败时需检查报告，修复后重新部署。

手动运行需要工作流文件已在仓库默认分支上，定时任务也只使用默认分支。若在 Fork 中完整演练，可以把包含这三个工作流的开发分支设为 **Fork 的默认分支**，并设置同名 `PAGES_BRANCH`。仅测试推送和自动部署时无需更换默认分支。

## 飞书日程同步

使用仅能读取指定共享日历的飞书企业自建应用。为测试站和正式站分别配置应用和日历。在飞书中明确设为 `public` 且状态为 `confirmed` 的日程才会发布。重复日程还要求主日程与实例分别符合条件。可见不代表允许自由参会。网站展示原始标题、北京时间、地点、会议号或入会链接、飞书详情链接。需要公开资料时，在描述中单独写一行 `Public-Link: https://example.org/guide`，每行一个。其余描述和参会名单不导出。

### 本地验收

使用 Python 3.11 或更新版本。在仓库外创建 INI 文件，`[feishu]` 下配置 `app_id`、`app_secret`、`calendar_id`。在仓库根目录执行以下命令，替换配置文件路径。访问 `http://127.0.0.1:8001/community.html#page=calendar&lang=zh` 核对日历和搜索。

```bash
python3 -B -m unittest discover -s scripts -v
preview=$(mktemp -d)
cp -R *.html search.json assets blog-news community docs "$preview/"
python3 -B scripts/sync_feishu_calendar.py --config /path/to/config.ini \
  --output "$preview/community/meetings/schedule.json" && \
  python3 -m http.server 8001 --bind 127.0.0.1 --directory "$preview"
```

### GitHub 上的试跑和发布

1. 在 **Secrets and variables → Actions → Secrets** 中分别添加 `FEISHU_APP_ID`、`FEISHU_APP_SECRET`、`FEISHU_CALENDAR_ID`。仅在可信分支运行同步。配置 `PAGES_BRANCH` 后，选择 **Sync Feishu calendar → Run workflow**，使用该分支，保持选项未勾选。查看公开场次数和数据是否变化。试跑不上传候选文件，也不提交。
2. 验收后设置仓库变量 `FEISHU_SYNC=manual`，手动运行并勾选 `publish`。分支规则须允许 `github-actions[bot]` 推送。数据有变化时只提交日程文件，并直接调用 **Deploy Pages**。发布的会议链接与会议号会进入公开 Git 历史。
3. 核实首次发布后，将 `FEISHU_SYNC` 改为 `scheduled`，且 `PAGES_BRANCH` 必须是默认分支。计划每 15 分钟同步一次，实际启动时间由 GitHub 调度。改回 `manual` 暂停定时，删除变量则仅可试跑。

每轮完整刷新北京时间本月起 12 个月内的场次，保留跨月日程。新版格式为 `{"version":1,"meetings":[...]}`，仅替换 `source` 为 `feishu` 的记录。手填条目必须明确标记 `visibility: public`、`status: confirmed`，若填写 `access` 则只接受 `Open`，否则停止同步并保留原文件。发布时若仓库数据未变化但线上日程不同，会重新部署。若线上文件无法访问，请手动运行 **Deploy Pages**。

认证、分页或解析失败时保留上一版。若最后一场也已取消或转为私密，自动同步会因空结果停止，旧版仍可见；请及时核实后手动勾选 `allow_empty` 和 `publish`，移除已同步条目。仅允许清空时才使用本地 `--allow-empty`。
