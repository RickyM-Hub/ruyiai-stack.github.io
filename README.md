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

- `community/working-groups/teams.json` 维护成员与工作组。`community/meetings/schedule.json` 维护北京时间的日程，当前条目为示例。发布正式日程时同步更新日历与搜索中的示例说明。
- 开源之夏按年份维护，例如 `community/ospp/2026/projects.json`。添加新年度时，在 `assets/js/ospp.js` 的 `osppYears` 中按年份降序登记。
- 贡献者名单由 `.github/workflows/update-contributors.yml` 调用 `scripts/generate-contributors.js` 更新到 `assets/contributors.json`。
- 页面入口为 `index.html`、`docs.html`、`blog-news.html` 和 `community.html`。页面模块和样式位于 `assets/js/` 与 `assets/css/`。保留旧入口和章节链接，例如 `docs.html#install?section=overview`、`blog.html#triton-on-riscv`。
- 提交前运行 `autocorrect --lint`、`pre-commit run --all-files` 和 `git diff --check`。提交说明使用 `[模块] 英文描述.`，例如 `[Docs] Update the installation guide.`。
