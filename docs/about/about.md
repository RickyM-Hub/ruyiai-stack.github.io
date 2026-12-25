# 关于 RuyiAI

## 为什么开发 RuyiAI
**RuyiAI**（RISC-V Unified Yottascale Infrastructure for AI）是面向 RISC-V 的开源 AI 系统软件栈。

同一个模型部署到不同的 RISC-V 芯片上，往往需要重新适配算子和工具链。RuyiAI 围绕 PyTorch 和 LLVM/MLIR 开发编译器、算子库与运行时，减少移植 DeepSeek、Llama、Qwen 等模型时的重复工作。

## 项目愿景
构建开放的人工智能计算基础设施。

- **统一接口**：让开发者用相同的方式编写和部署模型。
- **优化计算**：根据芯片的指令扩展与存储结构选择编译策略和算子实现。
- **开放协作**：让芯片厂商、系统软件开发者和算法工程师共同验证新硬件与新模型。

## 核心技术
从模型编译到算子执行，RuyiAI 重点解决三个问题：

- **如何利用硬件扩展？** Buddy Compiler 基于 MLIR 开展向量化优化，提供 RVV 测试环境、IME 方言和 Gemmini 支持。
- **如何开发算子？** 用 Triton-RISCV 或 TileLang-RISCV 描述计算逻辑，查看并调试编译器生成的中间表示。
- **如何执行算子？** 算子库（Ruyi DNN）提供计算实现，运行时负责硬件抽象、内存管理与任务调度。

## 组织与团队
RuyiAI 由 **中国科学院软件研究所（ISCAS）智能软件研究中心** 发起并主导。

团队成员来自系统架构、编译器和 AI 工程等领域，研究方向涵盖 AI 编译、高性能计算和系统优化。

欢迎开发者、研究机构和硬件厂商参与模型适配、算子优化与真机验证。

## 贡献者

在 [RuyiAI 各项目仓库](https://github.com/RuyiAI-Stack)中查看贡献者及提交记录。
