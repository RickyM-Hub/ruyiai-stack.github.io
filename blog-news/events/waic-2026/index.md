# WAIC 2026

## RuyiAI 在世界人工智能大会介绍 RISC-V 原生 AI 软件栈

2026 年 7 月 17 日至 20 日，世界人工智能大会（WAIC 2026）在上海举行。大会以“智能伙伴，共创未来”为主题。在 RISC-V 与 AI 融合发展论坛上，研究人员、开发者与产业代表讨论了如何利用开放指令集支持 AI 应用。

![世界人工智能大会 RISC-V 与 AI 融合发展论坛现场](./images/conference.webp)

中国科学院软件研究所智能软件研究中心介绍了 RuyiAI 的最新进展。这套开源系统软件栈以 RISC-V 为目标架构，为不同计算平台上的 AI 框架和应用提供编译、部署与优化工具。

## 从模型编译到硬件适配

大语言模型、计算机视觉、音频处理、科学计算和检索匹配对硬件的要求各不相同。RuyiAI 的设计目标是让这些应用共用一套软件接口，同时保留针对不同芯片优化的空间。

![RuyiAI 支持的应用与目标硬件](./images/goals.png)

RuyiAI 以 PyTorch 和 MLIR 为基础，整合 Buddy Compiler、Triton-RISCV、TileLang-RISCV、算子库和运行时。软件栈支持 RVV、AME、IME 及自定义指令扩展，面向 AI 系统级芯片（SoC）、加速器和主机服务器。项目希望通过开源协作，让更多硬件平台复用这些成果。

![从 AI 框架到 RISC-V 硬件的软件栈](./images/architecture.webp)

为跟踪 PyTorch 和 MLIR 的上游变化，RuyiAI 建立了持续集成平台 RVCI 和版本同步工具 SyncBots。项目在 GitHub 上维护 PyTorch 与 LLVM 的分支，将通用问题的修复提交到上游，并持续维护 RISC-V 专用扩展。

![上游代码同步与持续集成](./images/continuous-integration.png)

## 开源社区与后续工作

从向 MLIR 上游提交代码、发展 Buddy Compiler 社区，到构建 RuyiAI 软件栈，团队围绕实际 AI 负载持续研究多级编译技术。

![从 Buddy Compiler 到 RuyiAI 的发展历程](./images/timeline.png)

团队成员分别担任 RISC-V 国际基金会技术指导委员会委员、RISE AI/ML 工作组联合主席、CHIPS Alliance 董事和香山社区合伙人，参与处理器设计、AI 框架与系统软件的开源协作。

![开源社区协作](./images/community.png)

面向大模型、智能体和异构计算，RuyiAI 将继续完善框架适配与核心组件，结合实际应用需求推进软硬件协同设计。

## 延伸阅读

- [RuyiAI 项目报道](https://mp.weixin.qq.com/s/JwEvzRm9WFIp7wyAWbMAhw)
- [RuyiAI 官网](https://www.ruyiai.org/)
- [Buddy Compiler 源码](https://github.com/buddy-compiler/buddy-mlir)
- [Triton-RISCV 源码](https://github.com/RuyiAI-Stack/triton-riscv)
- [TileLang-RISCV 源码](https://github.com/RuyiAI-Stack/tilelang-riscv)
- [RISC-V 欧洲峰会海报](../risc-v-eu-2026/index.md)
- [EuroLLVM 技术演讲](https://www.youtube.com/watch?v=EELBpBA-XCE)
- [CGO · C4ML 研讨会海报](../c4ml-2024/index.md)
