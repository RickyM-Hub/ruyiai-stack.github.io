# 第一个 PyTorch 示例

先安装 PyTorch 和 Buddy Compiler。下面用 `torch.compile` 编译矩阵乘法函数，再传入两个 2048 × 2048 的随机矩阵，打印计算结果。

```python
import torch
from buddy.compiler.frontend import dynamo_compiler

def mm(a, b):
    return torch.matmul(a, b)

a = torch.rand(2048, 2048)
b = torch.rand(2048, 2048)

compiled_mm = torch.compile(mm, backend=dynamo_compiler)
y = compiled_mm(a, b)

print(y)
```
