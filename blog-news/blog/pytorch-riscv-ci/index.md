# PyTorch RISC‑V CI 实践

一次构建，多机并行。RuyiAI 将同一份 PyTorch 安装包分发到多台 RISC-V 设备，持续检查上游更新是否引入兼容性问题。

这套持续集成（CI）流程运行在 [RuyiAI 维护的 PyTorch 分支](https://github.com/RuyiAI-Stack/pytorch)上。核心测试已稳定运行，全量测试按历史耗时分片执行。

## 为什么需要真机测试

交叉编译能发现构建错误，却很难暴露浮点精度、计时、原子操作和高精度复数算子在真实处理器上的兼容性问题。

随着支持 RVV 1.0 的处理器逐渐普及，RuyiAI 开始在 riscv64 设备上直接构建和测试 PyTorch，跟踪上游变更，并将验证过的修复提交到上游。

技术背景见 [RISC-V 支持提案（RFC）](https://github.com/pytorch/pytorch/issues/171659)。原生构建、测试、算子优化与编译器适配的进展汇总在[跟踪议题](https://github.com/pytorch/pytorch/issues/180975)中。

## 从原生构建到回归测试

### 一次构建，多机复用

要在不同设备上比较运行结果，首先要统一构建环境和测试输入。

1. **构建安装包。** 在一台高性能 RISC-V 设备上生成 wheel，分发给各测试节点。
2. **统一依赖。** 以 Debian Trixie 为基线，使用 Python 3.13、GCC 14 和 OpenBLAS 0.3.33，逐步与上游环境对齐。
3. **获取软件包。** 通过 [RuyiRepo](https://github.com/RuyiRepo/ruyirepo) 获取构建和测试所需的 riscv64 依赖。

已向上游提交以下构建修复：

- [在 riscv64 上禁用 CUDA 绑定（#173663）](https://github.com/pytorch/pytorch/pull/173663)
- [仅在 x86 上使用 MKL（#178778）](https://github.com/pytorch/pytorch/pull/178778)

### 并行测试与故障定位

每轮测试都要回答两个问题：哪些用例失败了？哪些是本次变更引入的新问题？

1. **并行执行。** Jenkins 将测试集分配到多台 RISC-V 设备。按本次实践记录，核心测试每轮约 3 小时，全量测试每轮约 5 小时。
2. **平衡负载。** 外部 CI 无法直接使用上游的耗时数据。平台根据历史记录生成 `test_times.json`，按用例耗时分配任务，减少节点间的等待。
3. **区分已知失败与新增回归。** 受指令集、依赖或环境限制的用例在确认原因后才会列入排除清单（Blocklist）。新增失败不会自动忽略。
4. **保留日志。** 每轮生成 `failures.log`，记录失败用例及对应日志，便于从[测试归档](https://community-ci.openruyi.cn/misc/pytorch/)定位和复现问题。
5. **同步上游。** RuyiAI SyncBots 将 `pytorch:main` 同步到 RISC-V 工作分支后，自动触发核心测试。
6. **提交修复。** 先在 RuyiAI 分支定位和修复问题，完成回归验证后再向上游提交 Pull Request（PR）。

已提交的修复：

- [读取 L1 和 L2 缓存容量（cpuinfo #388）](https://github.com/pytorch/cpuinfo/pull/388)
- [改进 NaN 符号位处理（PyTorch #193334）](https://github.com/pytorch/pytorch/pull/193334)

正在开发与验证：

- PyTorch 量化引擎的 RISC-V 支持

## 如何验证新硬件与优化方案

统一的构建产物和测试基线可用于三类验证：

- **跨设备比较：** 区分处理器、指令扩展、工具链和运行环境带来的兼容性差异。
- **优化回归：** 修改算子、编译器或指令支持后，检查功能和兼容性是否受到影响。
- **接入新后端：** 为向量、矩阵和定制 AI 加速硬件逐步增加功能测试与性能评估。

## 测试环境与任务调度

通用 CI 节点提供硬件资源和任务执行环境。RuyiAI 的 PyTorch 流水线负责原生构建、测试分片和持续回归，保留每轮测试结果供开发者复查。

## 后续规划

后续工作将围绕上游支持和设备覆盖展开。

- 推动 RISC-V 真机测试接入 PyTorch 上游 CI，继续提交架构适配和算子优化。
- 增加 RISC-V 测试平台，持续验证不同硬件后端的功能与性能。

## 联系我们

项目进展与技术文档见 RuyiAI 官网及 GitHub 仓库。

项目合作与实习咨询：张洪滨（hongbin2019@iscas.ac.cn）。

## 参考链接

1. [RuyiAI 官方主页](https://www.ruyiai.org/)
2. [PyTorch RISC-V 支持 RFC](https://github.com/pytorch/pytorch/issues/171659)
3. [PyTorch 的 RISC-V 适配进展](https://github.com/pytorch/pytorch/issues/180975)
4. [RuyiAI 维护的 PyTorch 分支](https://github.com/RuyiAI-Stack/pytorch)
5. [RuyiRepo](https://github.com/RuyiRepo/ruyirepo)
6. [在 riscv64 上禁用 CUDA 绑定](https://github.com/pytorch/pytorch/pull/173663)
7. [仅在 x86 上使用 MKL](https://github.com/pytorch/pytorch/pull/178778)
8. [PyTorch RISC-V CI 结果归档](https://community-ci.openruyi.cn/misc/pytorch/)
9. [读取 L1 和 L2 缓存容量](https://github.com/pytorch/cpuinfo/pull/388)
10. [优化 NaN 符号位处理](https://github.com/pytorch/pytorch/pull/193334)
11. [RISC-V 测试排除清单（草案）](https://github.com/pytorch/pytorch/pull/195345)

<details>
<summary>原文与署名</summary>

RISC-V 原生适配是推动 PyTorch 生态在 RISC-V 平台落地的重要基础。中国科学院软件研究所 RuyiAI 团队联合玄铁团队、RISE AI/ML 工作组及社区伙伴，持续推进 PyTorch 在 RISC-V 架构上的原生构建、真机测试、兼容性验证与上游社区协作。

</details>
