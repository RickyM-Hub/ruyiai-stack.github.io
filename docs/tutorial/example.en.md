# First PyTorch example

Compile a PyTorch function with Buddy and call it with two random 2048 × 2048 matrices. Install PyTorch and Buddy before you run it.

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
