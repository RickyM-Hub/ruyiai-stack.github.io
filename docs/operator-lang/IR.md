# 中间表示（IR）输出（IR Dumps）

编译 Triton-RISCV 程序时，`triton-shared` 可以保存各阶段的中间表示（IR）。对照这些文件，就能定位某项变换在哪一步发生。

## 指定输出目录

环境变量 `TRITON_SHARED_DUMP_PATH` 决定编译器将 IR 文件写入哪个目录。

## 使用方法

先创建输出目录，例如 `/path/to/dump_dir`。

然后将 `TRITON_SHARED_DUMP_PATH` 设置为该目录路径：

`export TRITON_SHARED_DUMP_PATH=/path/to/dump_dir`

照常编译 Triton-RISCV 程序，编译器会将 IR 文件写入指定目录。

## 示例

以 `/tmp/ir_dumps` 为例，在运行程序前设置环境变量：

```sh
export TRITON_SHARED_DUMP_PATH=/tmp/ir_dumps
```

编译完成后，在 `/tmp/ir_dumps` 中查看各阶段的 IR 文件。

```sh
$ ls /tmp/ir_dumps
ll.ir  ll.mlir  tt.mlir  ttshared.mlir
```
