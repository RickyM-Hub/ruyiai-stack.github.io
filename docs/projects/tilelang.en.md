# TileLang-RISCV overview

TileLang-RISCV describes kernels as operations on tiles, giving you control over how data moves between memory and compute units.

## From tiles to hardware testing

For matrix multiplication, split the matrices into tiles, load each tile and accumulate partial results. Tile size affects how much data can be reused. TileLang-RISCV translates the computation from TVM TIR to MLIR and uses LLVM to generate target code.

## Where to start

Try a 128 × 128 matrix multiplication on K3 and verify the result with half-precision inputs and single-precision accumulation.

[Read the TileLang-RISCV guide](../operator-lang/tilelang.en.md)

## Further reading

- [Verify GEMM on K3](../operator-lang/tile-gemm.en.md)
- [Kernel languages](../operator-lang/operator-lang.en.md)
