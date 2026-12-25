# Buddy Compiler

Buddy Compiler 也可独立使用。开发者可以在同一套框架中设计领域专用编译器、实现优化规则并评估性能。

欢迎加入 [Buddy Compiler 的 Slack 社区](https://join.slack.com/t/buddycompiler/shared_invite/zt-13y6ibj4j-n6MQ8u9yCUPltCCDhLEmXg)，讨论编译器设计或参与开发。

在 [Buddy-CAAS 在线平台](https://buddy.isrc.ac.cn/)中，可以配置编译步骤（Pass）的执行顺序，查看不同后端的输出。操作方法见 [Buddy-CAAS 文档](https://buddy.ruyiai.org/Pages/Documentation/CAAS.html?lang=zh)。

## 从领域专用语言到目标硬件

领域专用语言（DSL）描述计算，领域专用架构（DSA）提供执行这些计算的硬件。Buddy Compiler 利用 [MLIR](https://mlir.llvm.org/) 的多级中间表示，将高层运算逐步转换为 [RISC-V](https://riscv.org/) 等目标架构上的代码。

以向量化为例，同一个算子在不同处理器上可用的指令和向量长度并不相同。如何复用已有的优化规则，同时利用特定硬件的扩展，是编译器设计中的关键问题。

MLIR 允许开发者扩展方言和转换规则，RISC-V 则支持自定义指令扩展。研究人员可以同时调整编译策略与硬件设计，比较不同方案的性能。

参阅 [Buddy Compiler 文档](https://buddy.ruyiai.org/Pages/Documentation.html?lang=zh)，或浏览[开放项目](https://buddy.ruyiai.org/Pages/OpenProjects.html?lang=zh)。

## 编译与性能评估

两个框架分别负责实现优化和测量效果。

- [buddy-mlir](https://github.com/buddy-compiler/buddy-mlir)

在编译器框架中接入语言前端，优化中间表示（IR），为目标架构生成代码，并扩展 MLIR 开发工具。

- [buddy-benchmark](https://github.com/buddy-compiler/buddy-benchmark)

在基准测试框架中添加特定领域的测试用例，比较编译器优化方案和算子库实现。

下图展示两个框架如何配合。

![Buddy Compiler 的编译器框架和基准测试框架](./images/compiler-overview.png)

## 论文与演讲

- Compiler Technologies in Deep Learning Co-Design: A Survey - [链接](https://spj.science.org/doi/10.34133/icomputing.0040)
- AutoConfig: A Configuration-Driven Automated Mechanism for Deep Learning Compilation Optimization - [链接](https://www.jos.org.cn/jos/article/abstract/7102)
- COMPASS: An Agent for MLIR Compilation Pass Pipeline Generation - [链接](https://link.springer.com/chapter/10.1007/978-3-031-98208-8_13)
- Buddy Compiler @ CGO C4ML Workshop 2024 - [海报](https://github.com/buddy-compiler/buddy-compiler.github.io/blob/master/Resources/BuddyCompiler%40C4ML2024.pdf) / [链接](https://www.c4ml.org/)
- Buddy Compiler @ EuroLLVM 2023
    - Buddy Compiler: An MLIR-based Compilation Framework for Deep Learning Co-design - [链接](https://www.youtube.com/watch?v=EELBpBA-XCE)
    - RISC-V Vector Extension Support in MLIR: Motivation, Abstraction, and Application - [链接](https://www.youtube.com/watch?v=i9dsjzVOvy8)
    - Image Processing Ops as first class citizens in MLIR: write once, vectorize everywhere! - [链接](https://www.youtube.com/watch?v=0xQ2lDY9RCw)
    - Buddy-CAAS: Compiler As A Service for MLIR - [链接](https://www.youtube.com/watch?v=f7USv-oAtvI)
