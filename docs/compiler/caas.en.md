# Inspect passes online

Use Buddy-CAAS to inspect MLIR changes. Select a built-in example and run the original pass pipeline as your baseline.

[Open Buddy-CAAS](https://buddy.isrc.ac.cn/)

## Find the transformation

Inspect the output of each pass until the operation changes. Disable that pass and compare the IR and execution logs. If a later stage fails, restore the pipeline and check the dialect it expects.

[Add Pass](AddPass.en.md)
