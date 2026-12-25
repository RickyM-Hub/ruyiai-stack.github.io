# 在 K3 上运行 Qwen3-VL-30B-A3B

用 Buddy Compiler 编译 Qwen3-VL-30B-A3B-Instruct 的文本解码器。每个 token 激活约 30 亿参数，不包含视觉编码器。

## 准备权重与工具链

下载模型到本地，将 QWEN3_VL_30B_A3B_DIR 指向权重目录。导入 f32 权重需要约 120 GB 主机内存。w4g32 按每 32 个权重共用一个 f16 缩放因子进行 int4 量化，产物中的权重约占 18 GB。

[按 K3 工具链指南准备交叉编译环境、LLVM 与 Buddy 的构建目录](https://github.com/buddy-compiler/buddy-mlir/blob/main/docs/K3DeepSeekR1.md)

## 编译 RAX

在 buddy-mlir 仓库根目录运行：

```bash
python3 tools/buddy-codegen/build_model.py \
  --spec models/qwen3_vl_moe/specs/k3_w4g32.json \
  --build-dir build \
  --local-model "${QWEN3_VL_30B_A3B_DIR}" \
  --cmake-args=-DBUDDY_RISCV_VLEN=1024 \
  --cmake-args=-DBUDDY_RISCV_ENABLE_ZFH_ZVFH=ON \
  --is-rvv-crosscompile \
  --riscv-gnu-toolchain "${BUILD_RISCV_GNU_TOOLCHAIN_DIR}" \
  --riscv-mlir-c-runner-utils "${RISCV_MLIR_C_RUNNER_UTILS}" \
  --riscv-llvm-build-dir "${RISCV_LLVM_BUILD_DIR}" \
  --buddy-mlir-build-dir "${BUDDY_MLIR_BUILD_DIR}"
```

## 在 K3 开发板执行推理

把 build/models/qwen3_vl_moe/ 下的模型及配套文件部署到 32 GB 的 K3，在产物目录中用板端 buddy-cli 运行：

```bash
sh -c 'echo 0 > /proc/set_ai_thread && exec buddy-cli --model qwen3_vl_moe.rax --prompt "What is RISC-V?"'
```

## 解码速度与测试条件

进迭时空 K3，8 个 A100 核心，32 GB 内存。使用贪心解码，交替测量三轮。下表为生成阶段的速度，单位为 token/秒，不含预填充耗时。

| 输入长度 | buddy-cli · w4g32 | llama.cpp · Q4_1 |
| --- | --- | --- |
| 短上下文 | 13.05 | 11.78 |
| 458 tokens | 11.95 | 10.95 |
| 900 tokens | 10.78 | 10.27 |

对照组使用同一开发板上的 SpacemiT Q4_1 GGUF 与 8 线程 llama-bench。两种量化格式、每个 token 读取的数据量不同，结果只对应本次配置。

[原始测试 · PR #981](https://github.com/buddy-compiler/buddy-mlir/pull/981) · [构建记录](https://github.com/buddy-compiler/buddy-mlir/blob/main/docs/K3Qwen3VLMoE.md)
