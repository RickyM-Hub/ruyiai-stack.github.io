# Run Qwen3-VL-30B-A3B on K3

Compile the Qwen3-VL-30B-A3B-Instruct text decoder. About three billion parameters are active per token. The vision encoder is excluded.

## Weights and toolchain

Set QWEN3_VL_30B_A3B_DIR to the local model checkpoint. FP32 import requires about 120 GB of host memory. The w4g32 variant uses one f16 scale per 32 int4 weights; the weights take about 18 GB.

[Follow the K3 toolchain guide to set up cross compilation and LLVM and Buddy build directories](https://github.com/buddy-compiler/buddy-mlir/blob/main/docs/K3DeepSeekR1.md)

## Build the RAX file

Run from the root of buddy-mlir:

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

## Run on the K3

Deploy the artifacts from build/models/qwen3_vl_moe/ to a 32 GB K3 and run the board’s buddy-cli in the model directory:

```bash
sh -c 'echo 0 > /proc/set_ai_thread && exec buddy-cli --model qwen3_vl_moe.rax --prompt "What is RISC-V?"'
```

## Decode speed and methodology

SpacemiT K3, 8 A100 cores, 32 GB RAM. Greedy decoding over three alternating runs. Throughput in tokens per second excludes prefill time.

| Context | buddy-cli · w4g32 | llama.cpp · Q4_1 |
| --- | --- | --- |
| Short context | 13.05 | 11.78 |
| 458 tokens | 11.95 | 10.95 |
| 900 tokens | 10.78 | 10.27 |

The baseline uses SpacemiT Q4_1 GGUF with eight llama-bench threads on the same board. Quantization formats and bytes read per token differ; the results apply to these configurations.

[Original results · PR #981](https://github.com/buddy-compiler/buddy-mlir/pull/981) · [Build notes](https://github.com/buddy-compiler/buddy-mlir/blob/main/docs/K3Qwen3VLMoE.md)
