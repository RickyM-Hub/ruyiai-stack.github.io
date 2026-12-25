# 卷积向量化

## 二维卷积的向量化

### 系数广播算法

系数广播（Coefficient Broadcasting，CB）将卷积核的同一系数广播到多个向量元素，以便并行计算多个输出。[原始研究](https://ieeexplore.ieee.org/abstract/document/8324097)使用内建函数实现了该算法，并在支持 Intel 高级向量扩展的处理器上评估了性能。

特定指令集的内建函数难以直接移植到其他处理器。用 MLIR 表示广播和向量运算后，可以复用 MLIR 和 LLVM 的转换规则，为不同目标生成代码。

该算法涉及的主要 MLIR 方言与操作包括：

- `affine.for`：按给定上下界与步长执行循环体。
- `affine.vector_load`：从缓冲区（MLIR MemRef）指定切片加载向量。
- `affine.vector_store`：将向量写回缓冲区（MLIR MemRef）指定切片。
- `vector.broadcast`：将标量或向量广播为 n 维结果向量。
- `vector.fma`：执行向量融合乘加（FMA）运算。

![二维卷积中系数广播算法的计算过程](./images/convolution-vectorization.png)

上图展示了算法流程：

- 迭代卷积核元素，并广播到 `vector1`。
- 按当前迭代索引将输入切片加载到 `vector2`。
- 按最外层循环索引将输出切片加载到 `vector3`。
- 对 `vector1`、`vector2`、`vector3` 执行乘加累积。
- 将结果向量写回输出缓冲区对应位置。
