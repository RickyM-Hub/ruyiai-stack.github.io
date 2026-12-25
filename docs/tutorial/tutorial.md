# 使用教程

## 模型端到端推理

以 DeepSeek-R1-Distill-Qwen-1.5B 为例，从源码构建工具链，编译模型并执行推理。

1. 构建 LLVM、MLIR 和 Buddy Compiler。
2. 将模型编译为 RAX 文件。
3. 用 `buddy-cli` 加载文件并执行推理。

构建选项随 LLVM 版本而异，请以当前 `buddy-mlir` 版本的构建说明和随附的 LLVM 子模块为准。下文各组以 `cd buddy-mlir` 开头的命令均从仓库的上一级目录执行。

### 1. 构建工具链

克隆 `buddy-mlir` 仓库，初始化 LLVM 子模块：

```bash
$ git clone git@github.com:buddy-compiler/buddy-mlir.git
$ cd buddy-mlir
$ git submodule update --init llvm
```

返回仓库的上一级目录，构建 LLVM、MLIR、Clang 和 OpenMP：

```bash
$ cd buddy-mlir
$ mkdir llvm/build
$ cd llvm/build
$ cmake -G Ninja ../llvm \
    -DLLVM_ENABLE_PROJECTS="mlir;clang;openmp" \
    -DLLVM_TARGETS_TO_BUILD="host;RISCV" \
    -DLLVM_ENABLE_ASSERTIONS=ON \
    -DOPENMP_ENABLE_LIBOMPTARGET=OFF \
    -DCMAKE_BUILD_TYPE=RELEASE \
    -DMLIR_ENABLE_BINDINGS_PYTHON=ON \
    -DPython3_EXECUTABLE=$(which python3)
$ ninja check-clang check-mlir omp
```

再从仓库的上一级目录开始，构建 Buddy Compiler，运行测试并设置环境变量：

```bash
$ cd buddy-mlir
$ mkdir build
$ cd build
$ cmake -G Ninja .. \
    -DMLIR_DIR=$PWD/../llvm/build/lib/cmake/mlir \
    -DLLVM_DIR=$PWD/../llvm/build/lib/cmake/llvm \
    -DLLVM_ENABLE_ASSERTIONS=ON \
    -DCMAKE_BUILD_TYPE=RELEASE \
    -DBUDDY_MLIR_ENABLE_PYTHON_PACKAGES=ON \
    -DPython3_EXECUTABLE=$(which python3)
$ ninja
$ ninja check-buddy
$ export BUDDY_MLIR_BUILD_DIR=$PWD
$ export LLVM_MLIR_BUILD_DIR=$PWD/../llvm/build
$ export PYTHONPATH=${BUDDY_MLIR_BUILD_DIR}/python_packages:${PYTHONPATH}
```

后续命令需要用到这些环境变量，请在同一个终端中继续操作。

### 2. 生成 RAX 文件

运行 `build_model.py` 编译模型。生成的 RAX 文件包含推理所需的编译结果。

从仓库的上一级目录开始，使用示例配置构建模型：

```bash
cd buddy-mlir
python3 tools/buddy-codegen/build_model.py \
  --spec models/deepseek_r1/specs/f32.json \
  --build-dir build
```

如果权重已按 Hugging Face 的目录结构保存在本地，可改用以下命令。在仓库根目录运行，并将 `--local-model` 后的路径替换为实际目录：

```bash
python3 tools/buddy-codegen/build_model.py \
  --spec models/deepseek_r1/specs/f32.json \
  --build-dir build \
  --local-model /path/to/DeepSeek-R1-Distill-Qwen-1.5B
```

示例生成的文件位于 `build/models/deepseek_r1/deepseek_r1.rax`。

### 3. 用 buddy-cli 执行推理

在仓库根目录运行 `buddy-cli`。用 `--model` 指定 RAX 文件，用 `--prompt` 传入提示词：

```bash
./build/bin/buddy-cli \
  --model ./build/models/deepseek_r1/deepseek_r1.rax \
  --prompt "Tell me a joke in 200 words."
```

如需绑定 NUMA 节点和 CPU 核心，请按本机配置调整以下参数：

```bash
# Equivalent to: numactl --cpunodebind=0,1,2,3 --interleave=0,1,2,3 taskset -c 0-47
./build/bin/buddy-cli \
  --numa 0,1,2,3 \
  --cpus 0-47 \
  --model ./build/models/deepseek_r1/deepseek_r1.rax \
  --prompt "Tell me a joke in 200 words."
```

更换提示词时，直接复用已生成的 RAX 文件即可。
