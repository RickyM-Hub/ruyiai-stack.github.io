# Buddy Compiler 简介

Buddy Compiler 把 PyTorch 模型编译成面向 RISC-V 硬件的可执行代码。

## 从模型到目标代码

以矩阵乘法为例，编译器先从 PyTorch 计算图中识别矩阵运算，再用 MLIR 表示循环和数据访问。针对支持向量指令的处理器，编译器可以将多次标量计算合并为向量运算。

## 从哪里开始

可以先编译一个 PyTorch 函数，观察输出，再尝试在 K3 上运行 Qwen 模型。

[查看 Buddy Compiler 文档](../compiler/compiler.md)

## 延伸阅读

- [第一个 PyTorch 示例](../tutorial/example.md)
- [在 K3 上运行 Qwen3-VL-30B-A3B](../tutorial/qwen.md)
- [RuyiAI Overview](../overview/overview.md)
