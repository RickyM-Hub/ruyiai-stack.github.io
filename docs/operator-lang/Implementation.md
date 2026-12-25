# 实现方案细节

**当前支持哪些内存访问模式？**

Triton-RISCV 程序可以读写任意内存地址。当前原型只能将具有结构化内存访问模式的程序转换为更低层的中间表示。

## 分析内存访问

转换前，编译器需要完成三项分析：

1. **指针分析：** 遍历中间表示（IR），从读写指令中提取结构化访问模式，用 `memref` 方言表示带步长的访问。当前实现尚未覆盖所有场景。
2. **用途分析：** 将指令分为仅计算地址的 `MetaUse` 和兼做数据处理的 `MixedUse`。对于后者，先复制相关指令并调整引用，再删除已由 `memref` 表达的冗余地址计算。
3. **掩码分析：** 处理带掩码的读写操作。

## 将 TTIR 运算转换为 Linalg

`TritonToLinalg` Pass 将 TTIR 运算转换为基于张量的 Linalg 运算，以便复用分块、融合等变换。读写内存时仍使用 `memref`，读取后由 `bufferization.to_tensor` 转回张量。以下是简化示例：

```mlir
tt.func @kernel(%afloat : !tt.ptr<bf16>, %res : !tt.ptr<bf16>) {
  %0 = tt.make_range {end = 128 : i32, start = 0 : i32} : tensor<128xi32>
  %1 = tt.splat %afloat : (!tt.ptr<bf16>) -> tensor<128x!tt.ptr<bf16>>
  %2 = tt.addptr %1, %0 : tensor<128x!tt.ptr<bf16>>, tensor<128xi32>
  %afm = tt.load %2 : tensor<128x!tt.ptr<bf16>>
  %3 = "tt.reduce"(%afm) ({
  ^bb0(%arg5: bf16, %arg6: bf16):
    %21 = arith.addf %arg5, %arg6 : bf16
    tt.reduce.return %21 : bf16
  }) {axis = 0 : i32} : (tensor<128xbf16>) -> bf16
  tt.store %res, %3 : !tt.ptr<bf16>
  tt.return
}
```

转换后：

```mlir
func.func @kernel(%arg0: memref<*xbf16>, %arg1: memref<*xbf16>, %arg2: i32, %arg3: i32, %arg4: i32) {
    %cst = arith.constant 0.000000e+00 : f32
    %reinterpret_cast = memref.reinterpret_cast %arg0 to offset: [0], sizes: [128], strides: [1] :
        memref<*xbf16> to memref<128xbf16, strided<[1]>>
    %alloc = memref.alloc() : memref<128xbf16>
    memref.copy %reinterpret_cast, %alloc : memref<128xbf16, strided<[1]>> to memref<128xbf16>
    %0 = bufferization.to_tensor %alloc restrict writable : memref<128xbf16>
    %1 = bufferization.alloc_tensor() : tensor<f32>
    %inserted = tensor.insert %cst into %1[] : tensor<f32>
    %reduced = linalg.reduce ins(%0 : tensor<128xbf16>) outs(%inserted : tensor<f32>) dimensions = [0]
      (%in: bf16, %init: f32) {
        %3 = arith.extf %in : bf16 to f32
        %4 = arith.addf %3, %init : f32
        linalg.yield %4 : f32
      }
    %extracted = tensor.extract %reduced[] : tensor<f32>
    %2 = arith.truncf %extracted : f32 to bf16
    %reinterpret_cast_0 = memref.reinterpret_cast %arg1 to offset: [0], sizes: [1], strides: [1] :
        memref<*xbf16> to memref<1xbf16, strided<[1]>>
    affine.store %2, %reinterpret_cast_0[0] : memref<1xbf16, strided<[1]>>
    return

}
```

读写指令的转换规则如下：

- `tt.load` 及相关地址计算指令（如 `tt.addptr` 和 `tt.splat`）转换为 `memref.reinterpret_cast`、`memref.alloc` 和 `memref.copy`。局部缓冲区初始化后，`bufferization.to_tensor` 将其转换为张量。缓冲化阶段会自动移除该转换。
- 在下面的 `tt.store` 转换示例中，`memref.reinterpret_cast` 创建目标缓冲区的视图，`tensor.extract_slice` 取出待写入的张量切片，`memref.subview` 选定对应的目标区域。最后，`bufferization.materialize_in_destination` 将切片写入该区域：

```
%reinterpret_cast = memref.reinterpret_cast %arg2 to offset: [...] memref<*xf32> to memref<1024xf32>
%extracted_slice = tensor.extract_slice %15[0] [%21] [1] : tensor<1024xf32> to tensor<?xf32>
%subview = memref.subview %reinterpret_cast[0] [%21] [1] : memref<1024xf32> to memref<?xf32>
bufferization.materialize_in_destination %extracted_slice in writable %subview
```

- `arith` 和 `math` 中的逐元素运算转换为 `linalg.generic`。
- `tt.dot` 转换为 `linalg.matmul`。
- `tt.reduce` 转换为 `linalg.reduce`。目前归约体只支持 `addf` 和 `maxf`。

## 测试

原型已用以下 Triton-RISCV 算子进行测试：

1. [向量加法](https://github.com/RuyiAI-Stack/triton-riscv/blob/main/python/examples/test_vec_add.py)
2. [融合 Softmax](https://github.com/RuyiAI-Stack/triton-riscv/blob/main/python/examples/test_softmax.py)
3. [矩阵乘法](https://github.com/RuyiAI-Stack/triton-riscv/blob/main/python/examples/test_matmul.py)
4. 层归一化
5. 融合注意力

用 pytest 运行 Python 测试前，请设置以下环境变量：
```
export BUDDY_MLIR_BINARY_DIR=<path-to-buddy-mlir-build/bin>
export LLVM_BINARY_DIR=<path-to-llvm-binaries>
export TRITON_SHARED_OPT_PATH=$TRITON_PLUGIN_DIRS/triton/build/<your-cmake-directory>/third_party/triton_shared/tools/triton-shared-opt/triton-shared-opt

pytest <path-to-triton-shared>/python/examples
```
除上述算子示例外，项目还提供覆盖其他场景的 lit 测试。
