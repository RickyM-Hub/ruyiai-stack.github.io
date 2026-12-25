# Triton-RISCV 简介

Triton-RISCV 将用 Python 编写的高性能算子编译到 RISC-V CPU。

## 用程序实例划分计算

编写矩阵乘法时，可以让一个程序实例负责输出矩阵中的一块。开发者指定读取哪些输入、如何累加以及写回的位置，编译器再把这些操作转换成目标处理器可以执行的指令。

## 从哪里开始

项目文档中的示例从两个 16 × 16 矩阵开始，用 PyTorch 核对计算结果，再跟踪编译过程中生成的中间表示。

[查看 Triton-RISCV 文档](../operator-lang/triton.md)

## 延伸阅读

- [中间层与 CPU 后端](../operator-lang/Triton-Risc-V-Overview.md)
- [导出中间表示](../operator-lang/IR.md)
- [算子编程语言](../operator-lang/operator-lang.md)
