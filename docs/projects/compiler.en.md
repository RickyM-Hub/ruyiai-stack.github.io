# Buddy Compiler overview

Buddy Compiler compiles PyTorch models into code that runs on RISC-V hardware.

## From model to machine code

For matrix multiplication, the compiler identifies the operation in a PyTorch graph, then expresses loops and memory access in MLIR. On processors with vector instructions, it can combine scalar operations into vector operations.

## Where to start

Start by compiling a PyTorch function and inspecting the output, then try running Qwen on K3.

[Read the Buddy Compiler guide](../compiler/compiler.en.md)

## Further reading

- [First PyTorch example](../tutorial/example.en.md)
- [Run Qwen3-VL-30B-A3B on K3](../tutorial/qwen.en.md)
- [RuyiAI Overview](../overview/overview.en.md)
