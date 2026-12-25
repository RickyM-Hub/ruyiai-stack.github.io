# TileLang-RISCV

TileLang-RISCV 使用 target="riscv"，把分块算子编译为 RISC-V 代码。原生 CPU 路径无需 CUDA 或 AMD GPU 工具链。

## 从计算分块到目标代码

TileLang-RISCV 的 Python 表达式生成 TVM TIR，再转换成 MLIR 的 Linalg、SCF、MemRef 和 Vector 操作。经过 LLVM 降级后，主机工具链生成共享库。

[算子编程语言](operator-lang.md) · [查看转换流程图](https://www.ruyiai.org/blog-news.html#page=RuyiAI2026&slide=10)

## 验证后端

[从源码构建实验性后端](https://github.com/RuyiAI-Stack/tilelang-riscv#readme)

在已构建好的 TileLang-RISCV 仓库根目录检查 Python 模块并运行后端测试。

```bash
python -c "import tilelang; print(tilelang.__file__)"
python -c "import tilelang.tladapter._native; print('native adapter: ok')"
python -m pytest -q testing/python/riscv/test_riscv_*.py
```

[在 K3 上验证 GEMM](tile-gemm.md)
