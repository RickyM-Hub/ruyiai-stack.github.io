# 在 K3 上验证 GEMM

示例计算 128 × 128 矩阵乘法，输入为 FP16，累加和输出为 FP32。需要 GNU Make 4.3+、启用 TILELANG_RISCV_MLIR_MODE 的 TileLang-RISCV、支持 K3 IME 的 Buddy/LLVM 和含静态 libc 的 RISC-V Linux GCC。

## 配置与编译

```bash
cp examples/riscv/gemm/config.mk.example examples/riscv/gemm/config.mk
```

修改 config.mk 中的 PYTHON、LLVM_ROOT、BUDDY_ROOT 和 GCC，再从仓库根目录执行：

```bash
make -C examples/riscv/gemm print-config
make -C examples/riscv/gemm k3
```

## 在 K3 上执行

将 examples/riscv/gemm/build/k3/gemm.elf 复制到 K3。固件须处于 FP16 模式（MCPM.BF16=0）。运行程序会绑定 CPU 8 并检查 vlenb=128。

```bash
./gemm.elf --cpu 8
```

核对输出中的 PASS 和 errors=0。

[完整 GEMM 示例](https://github.com/RuyiAI-Stack/tilelang-riscv/tree/main/examples/riscv/gemm)
