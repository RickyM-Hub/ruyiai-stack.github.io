# TileLang-RISCV

TileLang-RISCV compiles tiled kernels with target="riscv". The native CPU path does not require a CUDA or AMD GPU toolchain.

## From tiles to machine code

The Python DSL generates TVM TIR, then MLIR Linalg, SCF, MemRef and Vector operations. After lowering to LLVM, the host toolchain produces a shared library.

[Kernel languages](operator-lang.en.md) · [View the lowering diagram](https://www.ruyiai.org/blog-news.html#page=RuyiAI2026&slide=10)

## Verify the backend

[Build the experimental backend from source](https://github.com/RuyiAI-Stack/tilelang-riscv#readme)

From a built TileLang-RISCV checkout, check the Python module and run the backend tests.

```bash
python -c "import tilelang; print(tilelang.__file__)"
python -c "import tilelang.tladapter._native; print('native adapter: ok')"
python -m pytest -q testing/python/riscv/test_riscv_*.py
```

[Verify GEMM on K3](tile-gemm.en.md)
