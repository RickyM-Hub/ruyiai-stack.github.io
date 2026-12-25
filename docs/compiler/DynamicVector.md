# 动态向量表示（Dynamic Vector Representation）

本文介绍一项设计提案。背景与讨论见 [LLVM 社区 RFC](https://discourse.llvm.org/t/rfc-dynamic-vector-semantics-for-the-mlir-vector-dialect/75704)。

## 动态向量的语义

如果一次循环能处理的元素个数随运行条件变化，编译器该如何表示向量长度？提案为 MLIR 的 Vector 方言引入动态向量类型（如 `vector<?xf32>`），并定义 `vector.get_vl` 和 `vector.set_vl` 两个操作。

以下三个用例说明这种表示的用途。以 RISC-V 向量扩展（RVV）为例，提案演示了如何实现与向量长度无关（VLA）的编程模型，也为其他架构保留了自定义转换的空间。

动态向量可以与可伸缩向量、向量掩码及 Linalg 的分块向量化配合使用。

初版 RVV 方言衔接通用向量操作与 RISC-V 后端，并复用 LLVM 向量谓词（VP）操作表示带条件的向量计算。

## 背景与动机

部分向量处理器支持在执行期间改变向量长度。提案提出时，Vector 方言还不能直接表达这一行为。已有两种相关方案：

- **可伸缩向量类型：** 支持与向量长度无关的代码，但不能表示执行期间任意变化的向量长度。
- **RVV 方言提案：** 能表达 RVV 的动态向量计算，但难以跨架构复用。

因此，提案将硬件无关的动态向量语义放在 Vector 方言中。

## 提案内容

### 动态向量类型

动态向量的长度在运行时确定，也可以在程序执行过程中改变。类型中的 `?` 表示动态维度。

```
// 1-D vector type with one dynamic dimension and `i32` element type.
vector<?xi32>

// 2-D vector type with one dynamic dimension and `f32` element type.
vector<8x?xf32>
```

为简化起见，我们目前将动态维度数量限制为 1 个。后续将利用 `ShapedType` 中已有的动态形状基础设施，在 `VectorType` 中支持动态维度。

### 动态向量操作

我们引入两个关键操作 `vector.get_vl` 与 `vector.set_vl` 来管理动态向量长度。

`vector.get_vl` 用于获取某个配置下硬件所支持的**最大向量长度**（以向量元素个数计）。配置包括向量元素类型，以及一个可选的常量倍率，用于对硬件物理向量长度进行缩放。

```
// Syntax
%vl = vector.get_vl $element_type [, $multiplier] : index

// Examples:

// Element type `i32` and length multiplier `4`.
%vl = vector.get_vl i32, 4 : index

// Element type `i32` without length multiplier.
%vl = vector.get_vl i32 : index

```

在 VLA 向量化中，`vector.get_vl` 会在运行期动态获取硬件支持的最大向量长度。例如：若目标硬件的最大向量长度为 128-bit，则 `%vl = vector.get_vl i32, 4 : index` 将返回 16；若最大向量长度为 512-bit，则返回 64。

`vector.set_vl` 以元素个数指定长度，作用于区域（region）内的所有动态向量操作。区域可以返回动态向量，返回值保留原有长度。不同区域间如何传递这些值，仍需结合实际用例进一步定义。

```
// Syntax
($return_value =)? vector.set_vl $vector_length : index { $op* }


// Examples: Initialize a region with a dynamic vector length specified by %vl.

// Without return value.
func.func @vector_add(%in1: memref<?xi32>, %in2: memref<?xi32>, %out: memref<?xi32>) {
  %c0 = arith.constant 0 : index
  %dim_size = memref.dim %in1, %c0 : memref<?xi32>
  vector.set_vl %dim_size : index {
    %vec_input1 = vector.load %in1[%c0] : memref<?xi32>, vector<?xi32>
    %vec_input2 = vector.load %in2[%c0] : memref<?xi32>, vector<?xi32>
    %vec_output = arith.addi %vec_input1, %vec_input2 : vector<?xi32>
    vector.store %vec_output %out[%c0] : memref<?xi32>, vector<?xi32>
 }
}

// With return value.
func.func @vector_add(%in1: memref<?xi32>, %in2: memref<?xi32>) -> vector<?xi32> {
  %c0 = arith.constant 0 : index
  %dim_size = memref.dim %in1, %c0 : memref<?xi32>
  %vec_ret = vector.set_vl %dim_size : index {
    %vec_input1 = vector.load %in1[%c0] : memref<?xi32>, vector<?xi32>
    %vec_input2 = vector.load %in2[%c0] : memref<?xi32>, vector<?xi32>
    %vec_output = arith.addi %vec_input1, %vec_input2 : vector<?xi32>
    return %vec_output : vector<?xi32>
  } -> vector<?xi32>
  return %vec_ret : vector<?xi32>
}

```

组合这两个操作，程序就能根据硬件支持的最大长度和剩余元素数量动态调整向量长度。

嵌套的 `vector.set_vl` 区域可用于在同一计算中改变向量长度，例如位转换或控制流向量化。相关语义仍待更多用例验证。

### 三种使用方式

以下示例展示如何在不同层次使用 `vector.get_vl` 和 `vector.set_vl`。

```
// Skeleton of driving example.

#map = affine_map<(d0)[s0, s1] -> (s0, -d0 + s1)>

func.func @vector_add(%input1: memref<?xi32>, %input2: memref<?xi32>, %output: memref<?xi32>) {
  %c0 = arith.constant 0 : index
  // Get the dimension of the workload.
  %dim_size = memref.dim %input1, %c0 : memref<?xi32>
  // Perform dynamic vector addition.
  [ ... see use cases below ...]
}
```

用例一：每次迭代设置向量长度

在 Linalg 向量化循环中，每次迭代都调用 `vector.set_vl`。通常使用 `vector.get_vl` 返回的最大长度，最后一次迭代按剩余元素数缩短。

```
// Returns four times the physical vl for element type i32.
%vl = vector.get_vl i32, 4 : index

scf.for %idx = %c0 to %dim_size step %vl { // Tiling
  %it_vl = affine.min #map(%idx)[%vl, %dim_size]
  vector.set_vl %it_vl : index {
    %vec_input1 = vector.load %input1[%idx] : memref<?xi32>, vector<?xi32>
    %vec_input2 = vector.load %input2[%idx] : memref<?xi32>, vector<?xi32>
    %vec_output = arith.addi %vec_input1, %vec_input2 : vector<?xi32>
    vector.store %vec_output %output[%idx] : memref<?xi32>, vector<?xi32>
  }
}
```

用例二：分别设置主循环和尾部循环的向量长度

在 Linalg 主循环前设置一次向量长度，处理完主体数据后，再按剩余元素数为尾部循环设置长度。

```
// Returns four times the physical vl for element type i32.
%vl = vector.get_vl i32, 4 : index
%steps = arith.floordivsi %dim_size, %vl : index
%main_ub = arith.multi %steps, %vl : index
vector.set_vl %vl : index {
  scf.for %idx = %c0 to %main_ub step %vl {
    %vec_input1 = vector.load %input1[%idx] : memref<?xi32>, vector<?xi32>
    %vec_input2 = vector.load %input2[%idx] : memref<?xi32>, vector<?xi32>
    %vec_output = arith.addi %vec_input1, %vec_input2 : vector<?xi32>
    vector.store %vec_output %output[%idx] : memref<?xi32>, vector<?xi32>
  }
}

%rem_ub = %dim_size - %main_ub
%cond = arith.cmpi sgt, %rem_ub, %c0 : index
scf.if %cond {
  vector.set_vl %rem_ub : index {
    %vec_input1 = vector.load %input1[%rem_idx] : memref<?xi32>, vector<?xi32>
    %vec_input2 = vector.load %input2[%rem_idx] : memref<?xi32>, vector<?xi32>
    %vec_output = arith.addi %vec_input1, %vec_input2 : vector<?xi32>
    vector.store %vec_output %output[%rem_idx] : memref<?xi32>, vector<?xi32>
  }
}
```

用例三：把整个维度作为一个向量

将向量长度设为该维度的大小，就可以在更高的抽象层次上用 `vector.set_vl` 表示整个向量循环。

```
// The `dim_size` represents the whole size of the workload.
vector.set_vl %dim_size : index {
  %vec_input1 = vector.load %input1[%c0] : memref<?xi32>, vector<?xi32>
  %vec_input2 = vector.load %input2[%c0] : memref<?xi32>, vector<?xi32>
  %vec_output = arith.addi %vec_input1, %vec_input2 : vector<?xi32>
  vector.store %vec_output %output[%c0] : memref<?xi32>, vector<?xi32>
}
```

此例仅说明设计思路，完整实现超出了本提案的范围。

### 初版 RVV 方言

提案中的 RVV 方言最初只包含 `rvv.set_vl`，用于转换 `vector.get_vl` 和 `vector.set_vl`。动态向量计算和访存计划采用 LLVM 方言中的 VP 内建函数表示，后续再扩展 RVV 专用操作。

转换为 RVV 的示例

转换分为三步：

- 将 `vector.get_vl` 和 `vector.set_vl` 转换为 `rvv.set_vl`。
- 将向量计算转换为 VP 操作。
- 按 LLVM 的 RVV 约定，将动态向量类型转换为可伸缩向量类型。

以下是用例一中向量加法的转换过程：

```
%vlmax = rvv.set_vl %max, i32, 4 : index
scf.for $idx = %c0 to %dim_size step %vlmax { // Tiling
  %it_vl = affine.min #map(%idx)[%vlmax, %dim_size]
  %vl = rvv.set_vl %it_vl, i32, 4 : index
  %mask = vector.create_mask %vl : vector<[8]xi1>
  %iptr_1 = ... ... // Resolve the input1 memref pointer
  %iptr_2 = ... ... // Resolve the input2 memref pointer
  %iptr_out = ... ... // Resolve the output memref pointer
  %vec_1 = "llvm.intr.vp.load" (%iptr_1, %mask, %vl) :
        (!llvm.ptr<i32>, vector<[8]xi1>, i32) -> vector<[8]xf32>
  %vec_2 = "llvm.intr.vp.load" (%iptr_2, %mask, %vl) :
        (!llvm.ptr<i32>, vector<[8]xi1>, i32) -> vector<[8]xf32>
  %res = "llvm.intr.vp.add" (%vec1, %vec2, %mask, %vl) :
        (vector<[8]xi32>, vector<[8]xi32>, vector<[8]xi1>, i32) -> vector<[8]xi32>
  "llvm.intr.vp.store" (%res, %iptr_out, %mask, %vl) :
        (vector<[8]xf32>, !llvm.ptr<f32>, vector<[8]xi1>, i32) -> ()
}
```
