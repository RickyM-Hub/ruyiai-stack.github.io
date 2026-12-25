# 总览

## 1. 独立转换
可以单独运行转换工具，将 TTIR 方言转换为中间层方言，用于测试、验证或交给其他 MLIR 编译器继续处理。

独立使用示例：
```
triton-shared-opt --triton-to-linalg %file
```

## 2. 集成到 Triton-RISCV 后端
将中间层生成的 CMake 目标和头文件引入 Triton-RISCV 后端，即可复用转换逻辑。原文将示例后端列为后续发布内容。

## 3. 使用参考 CPU 后端
实验性 CPU 后端复用现有的 MLIR Pass。构建完成后，按以下方式将其设为 Triton-RISCV 的当前驱动：

```python

import triton
from triton.backends.triton_shared.driver import CPUDriver

triton.runtime.driver.set_active(CPUDriver())
```

更多示例请参考 `python/examples`。
