# TReX

TReX 是高性能算子方向的项目入口。目前还没有可核实的公开安装包和调用示例。本页收录可用于后续对比的验证方法。

## 准备可复现的算子测试

以矩阵乘法为例，固定 M、N、K、输入精度、累加精度和随机种子。先用 PyTorch 生成参考值，记录允许的绝对误差与相对误差。

核对结果后，分别记录首次编译时间和预热后的多次执行时间。报告芯片、指令扩展、线程数和软件版本，方便其他人复测。

[Triton-RISCV 对照示例](../operator-lang/triton.md) · [在 K3 上验证 GEMM](../operator-lang/tile-gemm.md) · [参与 TReX 讨论](https://zulip.ruyicommunity.cn/#narrow/channel/4-RuyiAI)
