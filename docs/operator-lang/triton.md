# Triton-RISCV

Triton-RISCV 让 Python 编写的算子在 RISC-V 上编译执行。程序把数据分块加载到寄存器，用 tl.dot 表达矩阵乘法，再将结果写回内存。

## 验证第一个算子

[构建 Triton-RISCV](https://github.com/RuyiAI-Stack/triton-riscv#readme) · [Triton-RISCV 移植实践：从构建到真机验证](../../blog-news/blog/triton-on-riscv/index.md)

安装 PyTorch 与 RISC-V CPU 后端后，将以下示例保存为 gemm.py，运行 python gemm.py。一个程序实例计算完整的 16 × 16 矩阵。

```python
import torch
import triton
import triton.language as tl

@triton.jit
def matmul(a, b, c, N: tl.constexpr):
    x = tl.arange(0, N)
    i = x[:, None] * N + x[None, :]
    A, B = tl.load(a + i), tl.load(b + i)
    tl.store(c + i, tl.dot(A, B))

device = triton.runtime.driver.active.get_active_torch_device()
assert device.type == 'cpu'
a = torch.randn(16, 16, device=device)
b = torch.randn_like(a)
c = torch.empty_like(a)
matmul[(1,)](a, b, c, N=16)
print(torch.allclose(c, a @ b, rtol=1e-3, atol=1e-3))
```

输出 True 说明结果在设定误差内与 PyTorch 一致。再改变矩阵规模，分别记录首次编译与预热后的执行时间。

## 跟踪编译流程

[中间层与 CPU 后端](Triton-Risc-V-Overview.md) · [从 Triton-RISCV 到 Linalg](Implementation.md) · [导出中间表示](IR.md) · [调试 Triton-RISCV 程序](Debug.md)
