# 调试 Triton-RISCV 程序

构建 `triton-shared` 时，可以启用 LLVM 的运行时检查工具。AddressSanitizer（ASan）可报告缓冲区越界等内存错误，ThreadSanitizer（TSan）可报告数据竞争。具体选项见[调试工具配置指南](https://github.com/RuyiAI-Stack/triton-riscv/blob/main/triton-san/README.md)。
