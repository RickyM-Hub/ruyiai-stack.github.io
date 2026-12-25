# Buddy Compiler 合入 K3 上的 Qwen3-VL-30B-A3B 文本解码支持

主分支已支持在进迭时空 K3 上运行 Qwen3-VL-30B-A3B 的文本解码器。

在配备 32 GB 内存的 K3 上，短上下文测试的文本解码速度为 13.05 token/s。这个结果只衡量文本解码，不包含视觉编码或图文推理。

[在 K3 上运行 Qwen3-VL-30B-A3B](../../../docs/tutorial/qwen.md)

[查看合入记录与测试结果 · PR #981](https://github.com/buddy-compiler/buddy-mlir/pull/981)
