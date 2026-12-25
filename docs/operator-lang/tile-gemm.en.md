# Verify GEMM on K3

For 128 × 128 GEMM with FP16 input and FP32 accumulation and output, use GNU Make 4.3+, TileLang-RISCV with TILELANG_RISCV_MLIR_MODE, K3 IME support in Buddy/LLVM and RISC-V Linux GCC with static libc.

## Configure and build

```bash
cp examples/riscv/gemm/config.mk.example examples/riscv/gemm/config.mk
```

Set PYTHON, LLVM_ROOT, BUDDY_ROOT and GCC in config.mk, then run at the repository root:

```bash
make -C examples/riscv/gemm print-config
make -C examples/riscv/gemm k3
```

## Run on K3

Copy examples/riscv/gemm/build/k3/gemm.elf to K3 with FP16 firmware mode (MCPM.BF16=0). The runner binds to CPU 8 and checks vlenb=128.

```bash
./gemm.elf --cpu 8
```

Check the output for PASS and errors=0.

[Complete GEMM example](https://github.com/RuyiAI-Stack/tilelang-riscv/tree/main/examples/riscv/gemm)
