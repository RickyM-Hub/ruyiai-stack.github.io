# TReX

TReX is listed under high-performance kernels. A public package and API example are not yet confirmed. Use this checklist to prepare a reference measurement.

## Prepare a reproducible kernel test

For matrix multiplication, fix M, N, K, input and accumulator types and the random seed. Produce a PyTorch reference and record absolute and relative tolerances.

Once verified, record compilation time separately from repeated, warmed-up executions. Include the processor, extensions, thread count and software versions.

[Triton-RISCV reference](../operator-lang/triton.en.md) · [Verify GEMM on K3](../operator-lang/tile-gemm.en.md) · [Discuss TReX](https://zulip.ruyicommunity.cn/#narrow/channel/4-RuyiAI)
