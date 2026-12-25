# Triton-RISCV overview

Triton-RISCV compiles high-performance kernels written in Python for RISC-V CPUs.

## Dividing work among program instances

For matrix multiplication, each program instance can compute a block of the output. You specify which inputs to read, how to accumulate values and where to write the result. The compiler lowers these operations to instructions for the target processor.

## Where to start

The guide starts with two 16 × 16 matrices. Check the output against PyTorch, then inspect the intermediate representations produced during compilation.

[Read the Triton-RISCV guide](../operator-lang/triton.en.md)

## Further reading

- [Intermediate layer and CPU backend](../operator-lang/Triton-Risc-V-Overview.en.md)
- [Intermediate Representation (IR) Output](../operator-lang/IR.en.md)
- [Kernel languages](../operator-lang/operator-lang.en.md)
