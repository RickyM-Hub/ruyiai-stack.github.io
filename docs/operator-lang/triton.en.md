# Triton-RISCV

Triton-RISCV compiles Python kernels for RISC-V. Load a tile, compute its matrix product with tl.dot and store the result.

## Check your first kernel

[Build Triton-RISCV](https://github.com/RuyiAI-Stack/triton-riscv#readme) · [Triton-RISCV: from build to hardware tests](../../blog-news/blog/triton-on-riscv/index.en.md)

With PyTorch and the RISC-V CPU backend installed, save as gemm.py and run python gemm.py. A single program computes the full 16 × 16 matrix.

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

True means the result agrees with PyTorch at the specified tolerances. Measure compilation separately from steady-state execution.

## Inspect compilation

[Intermediate layer and CPU backend](Triton-Risc-V-Overview.en.md) · [Implementation](Implementation.en.md) · [Intermediate Representation (IR) Output](IR.en.md) · [Debug](Debug.en.md)
