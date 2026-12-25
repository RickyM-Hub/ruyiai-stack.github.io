# TileLang-RISCV 简介

TileLang-RISCV 用分块的方式描述算子，便于控制数据如何在内存和计算单元之间移动。

## 从分块计算到硬件验证

以矩阵乘法为例，可以把大矩阵拆成小块，依次加载、计算和累加。调整分块大小会改变数据复用方式。TileLang-RISCV 将这些操作从 TVM TIR 转换为 MLIR，再通过 LLVM 生成目标代码。

## 从哪里开始

可以在 K3 上验证一个 128 × 128 的矩阵乘法，检查半精度输入、单精度累加时的计算结果。

[查看 TileLang-RISCV 文档](../operator-lang/tilelang.md)

## 延伸阅读

- [在 K3 上验证 GEMM](../operator-lang/tile-gemm.md)
- [算子编程语言](../operator-lang/operator-lang.md)
