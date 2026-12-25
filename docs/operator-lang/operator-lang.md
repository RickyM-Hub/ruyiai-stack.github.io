# RuyiAI 算子编程语言

![RuyiAI 算子编程语言](./images/operator-lang.webp)

通过 **Triton-RISCV** 或 **TileLang-RISCV** 的 Python 接口描述计算逻辑，在 RISC-V 平台上编译和执行算子。

两个前端生成的中间表示（IR）都可转换为 MLIR 的 Linalg 表示。Buddy Compiler 随后优化这些运算，逐步转换到更低层的表示，最终生成 RISC-V 目标代码。这样，两种语言可以共用编译器的优化规则和后端。
