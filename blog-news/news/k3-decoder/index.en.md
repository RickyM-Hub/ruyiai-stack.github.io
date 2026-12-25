# Buddy Compiler adds Qwen3-VL-30B-A3B text decoding on K3

The main branch now supports running the Qwen3-VL-30B-A3B text decoder on SpacemiT K3.

On a K3 with 32 GB of memory, text decoding reached 13.05 tokens per second with short prompts. This measurement excludes image encoding and multimodal inference.

[Run Qwen3-VL-30B-A3B on K3](../../../docs/tutorial/qwen.en.md)

[View the merge and test results · PR #981](https://github.com/buddy-compiler/buddy-mlir/pull/981)
