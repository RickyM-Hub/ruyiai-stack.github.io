# TReX overview

TReX focuses on running and validating high-performance kernels, comparing accuracy and execution time across implementations.

## Comparing two kernel implementations

Instruction extensions, data layout and thread count can all affect execution time. Fix the matrix shapes, data types and input values, then check that both implementations agree with a reference within the chosen tolerance.

## Where to start

Start with an existing matrix multiplication example and measure compilation separately from execution after warm-up. The TReX guide lists the environment details needed to repeat the test.

[Read the TReX guide](../runtime/trex.en.md)

## Further reading

- [Operator libraries](../operator-lib/operator-lib.en.md)
- [Verify GEMM on K3](../operator-lang/tile-gemm.en.md)
