# Triton-RISCV 移植实践：从构建到真机验证

在没有 GPU 后端的 RISC-V 主机上构建 Triton-RISCV，需要先解决编译器对 GPU 工具链的依赖。本文介绍构建配置、链接选项和代码生成流程。

[查看 Triton-RISCV 源码](https://github.com/RuyiAI-Stack/triton-riscv)

`triton-riscv` 从 `triton-shared` 分支发展而来。本文记录的基础测试已在 SG2044 上通过，其他平台仍在验证中。

![在 RISC-V 上通过测试的截图](./images/test-pass.jpg)

这个版本需要手动配置部分依赖。预编译安装包以及 Buddy Compiler 的向量化等优化 Pass 仍在开发或测试中。

另一种方案是提前编译（AOT），在其他平台上交叉编译 RISC-V 目标代码。

**Triton-RISCV 编译器的移植与适配**

[阅读 AOT 交叉编译实践](https://mp.weixin.qq.com/s/GIUEbW4lQb3-c1DjKwucTA)





## 移植的难点

要让 Triton-RISCV 在 RISC-V 上独立构建，哪些 GPU 依赖可以移除，哪些仍要保留？

上游编译器最初面向 GPU 设计。即使使用插件接口，默认链接配置仍会引入 NVIDIA 和 AMD 的后端库：

``` cmake
set(TRITON_LIBRARIES
    ${triton_libs}
    ${triton_plugins}
    ...
    # LLVM
    LLVMPasses
    LLVMNVPTXCodeGen
    LLVMAMDGPUCodeGen
    LLVMAMDGPUAsmParser
    ...
)
```

构建 `libtriton.so` 时，部分核心代码仍引用 GPU 方言和转换规则。直接移除所有 GPU 相关目标会导致构建失败。

因此，构建时保留必要的中间表示和转换规则，只在启用相应后端时引入特定平台的依赖。




## 从 Python 到 RISC-V 目标文件

- 使用 `@triton.jit` 标注 Python 函数。
- Triton-RISCV 将抽象语法树（AST）转换为 TTIR。
- `triton-shared-opt` 将 TTIR 转换为 MLIR 的 Linalg 方言。
- `buddy-opt` 或 `mlir-opt` 将 Linalg 运算转换为 LLVM 方言。
- `mlir-translate` 生成 LLVM IR。
- LLVM 工具链生成目标文件。




## 按需引入后端依赖

## Python 构建脚本（`setup.py`）

修改 `setup.py`，只加载外部后端，取消默认启用的 NVIDIA 和 AMD 后端：

``` python
# 原：backends = [*BackendInstaller.copy(["nvidia", "amd"]), *BackendInstaller.copy_externals()]

backends = [*BackendInstaller.copy_externals()]
```

仅在启用 NVIDIA 后端时下载相关依赖，避免在 RISC-V 主机上查找不适用的软件包。

**延伸阅读：NVIDIA 的 RISC-V 支持计划**

[了解 CUDA 对 RISC-V 的支持](https://riscv.org/blog/nvidia-to-bring-cuda-platform-support-to-the-risc-v/)

``` python
if any(b.name == "nvidia" for b in backends):
    download_and_copy_dependencies()
```

将依赖 GPU 后端的 CMake 选项 `TRITON_BUILD_UT` 和 `TRITON_BUILD_PROTON` 默认设为 `OFF`。




## 保留核心变换依赖的方言

TritonInstrumentToLLVM 和 TritonGPU 等变换会引用 NVGPUIR、NVWSIR 与 NVWSTransforms。这些目标本身不依赖 NVIDIA 闭源库。未启用 NVIDIA 后端时，无需获取完整的 `third_party/nvidia/`，只需单独纳入相关头文件和方言：

``` cmake
if (NOT "nvidia" IN_LIST TRITON_CODEGEN_BACKENDS)
  include_directories(${PROJECT_SOURCE_DIR}/third_party/nvidia/include)
  include_directories(${PROJECT_BINARY_DIR}/third_party/nvidia/include)
  add_subdirectory(third_party/nvidia/include/Dialect/NVGPU)
  add_subdirectory(third_party/nvidia/lib/Dialect/NVGPU)
  add_subdirectory(third_party/nvidia/include/Dialect/NVWS)
  add_subdirectory(third_party/nvidia/lib/Dialect/NVWS)
endif()
```

这样，即使只构建 RISC-V 后端，也能编译核心中间表示和变换。




## 按需链接 LLVM 目标与主机架构

- **NVPTX**：仅当 `LLVM_TARGETS_TO_BUILD` 包含 NVPTX 时链接
`LLVMNVPTXCodeGen`。

- **AMDGPU**：仅当包含 AMDGPU 时链接：

  - LLVMAMDGPUCodeGen
  - LLVMAMDGPUAsmParser

- **RISC-V**：当 `LLVM_TARGETS_TO_BUILD` 包含 RISCV 时链接：

  - LLVMRISCVCodeGen
  - LLVMRISCVAsmParser
  - LLVMRISCVDesc
  - LLVMRISCVDisassembler
  - LLVMRISCVInfo

接下来，在根据 `CMAKE_SYSTEM_PROCESSOR` 选择 LLVM 库时加入 `riscv64` 分支：

``` cmake
elseif(CMAKE_SYSTEM_PROCESSOR MATCHES "riscv64")
  list(APPEND TRITON_LIBRARIES
    LLVMRISCVCodeGen
    LLVMRISCVAsmParser
  )
```

在 RISC-V 主机上构建时，链接对应的 CodeGen 和 AsmParser 库，生成本机代码。



## Triton-RISCV 源码改动汇总

下表按文件列出主要调整。

  ---------------------------------------------------------------------------------------------------
| 文件 | 改动要点 |
|------|----------|
| CMakeLists.txt | NVWS/NVGPU 在无 NV 后端时仍参与构建；按 LLVM 目标与主机架构条件链接 NVPTX/AMDGPU/RISCV；为 riscv64 增加库；TRITON_ENABLE_* 宏；Proton/bin/test 按后端存在与否决定是否构建 |
| bin/CMakeLists.txt | TritonAMDGPUTestAnalysis 按 AMD 后端条件链接 |
| bin/RegisterTritonDialects.h | 用 `TRITON_ENABLE_*` 控制 NVIDIA 和 AMD 相关头文件的引入及方言注册。 |
| lib/Dialect/TritonGPU/Transforms/CMakeLists.txt | NVWSIR/NVWSTransforms 依赖顺序调整 |
| python/src/gluon_ir.cc | AMD 专用类型与 API 用 TRITON_ENABLE_AMD 包裹 |
| setup.py | 仅使用外部后端；仅 nvidia 时下载依赖；TRITON_BUILD_UT / TRITON_BUILD_PROTON 按内建后端开关 |
| third_party/proton/CMakeLists.txt | Proton test 仅在 TRITON_BUILD_UT 时加入 |
| third_party/proton/Dialect/CMakeLists.txt | Proton 插件及 NV/AMD 库按 TRITON_CODEGEN_BACKENDS 条件构建与链接 |
| third_party/proton/Dialect/lib/ProtonGPUToLLVM/CMakeLists.txt | Proton NVIDIA/AMD 子目录按后端条件添加 |
  ---------------------------------------------------------------------------------------------------

完成这些修改后，还需要通过插件将 RISC-V 编译流程接入 Triton-RISCV。

插件负责衔接 Triton-RISCV 前端与 RISC-V 代码生成工具。



## 移植结果

将 GPU 运行时依赖与核心构建流程分开后，只需 RISC-V LLVM 工具链即可编译并链接 Triton-RISCV 库，为接入 RISC-V 后端提供基础。
