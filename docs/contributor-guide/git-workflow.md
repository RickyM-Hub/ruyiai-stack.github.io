<!-- # Git 开源工作流程

RuyiAI 社区采用 Fork + Pull
Request 的工作模式进行开源贡献。

--- -->

## 首次配置

先在 GitHub 上创建个人仓库，再配置本地仓库和上游地址。

### 1. Fork 项目

在 GitHub 上将上游仓库（`upstream`）Fork 到个人账户。

### 2. 克隆个人仓库

将个人仓库克隆到本地。Git 默认将该远程仓库命名为 `origin`：

``` bash
git clone https://github.com/yourname/project.git
cd project
```

### 3. 添加上游仓库

添加 `upstream`，方便后续同步上游代码：

``` bash
git remote add upstream https://github.com/upstream/project.git
```

可通过以下命令确认远程仓库配置：

``` bash
git remote -v
```

确认 `origin` 指向个人仓库，`upstream` 指向上游仓库。

---

## 日常开发

每次开发新功能或修复问题时，使用独立分支。

### 1. 同步上游代码

先更新本地的主分支：

``` bash
git checkout main
git fetch upstream
git rebase upstream/main
```

---

### 2. 创建新分支

从最新的 `main` 创建开发分支：

``` bash
git checkout -b xxx
```


> 分支名应说明改动目的，例如 `feature/add-vector-pass`、`fix/memory-leak` 或 `refactor/code-structure`。

---

### 3. 本地开发

在开发分支修改代码。每次提交只解决一个问题，方便评审和回溯。

---

### 4. 添加修改至暂存区

``` bash
git add .
```

> 也可以精确添加文件，例如：
>
> ``` bash
> git add src/file.cpp
> ```

---

### 5. 提交代码

``` bash
git commit -m "commit message"
```

> 提交说明示例：
>
> - `[IR] Add support for vector region.`
> - `[Fix] Resolve segmentation fault in pass pipeline.`
> - `[NFC] Update README.`

---

### 6. 同步上游最新改动

确认当前位于开发分支，再执行以下命令：
``` bash
git fetch upstream
git rebase upstream/main
```

若出现冲突，手动解决后继续：

``` bash
git add .
git rebase --continue
```

---

### 7. 推送至个人 GitHub 仓库

``` bash
git push origin 本地分支名:目标分支名

# 例如
git push origin feature/add-vector-pass:feature/add-vector-pass
```

---

### 8. 提交 Pull Request（PR）

1. 登录 GitHub，打开个人仓库。
2. 选择“Compare & pull request”。
3. 向上游仓库提交 PR，等待评审。

---

### 9. 根据评审意见修改代码

``` bash
git add .
git commit -m "fix according to review comments"
git push origin xxx:xxx
```

如需将当前分支变基到上游最新提交，请执行：

``` bash
# 若仅同步到最新 upstream（没有新增代码修改）
git fetch upstream
git rebase upstream/main

# 若 rebase 过程中产生冲突：解决后继续
git add .
git rebase --continue

# rebase 改写了提交历史，需要强制推送
git push --force-with-lease origin xxx
```

推送后，原 PR 会自动更新，无需重新提交。
