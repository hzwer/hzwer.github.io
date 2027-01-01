# 如何评价谷歌等机构提出的 Model soups：刷新 ImageNet1K 新纪录90.94%？

2022-03-13 · [知乎原文](https://www.zhihu.com/answer/2387053221)

这类技巧最简单的一种实现，把一个模型一直微调，选一些训练后阶段的模型取参数平均，在目标检测和图像分类上都有涨点验证。

神奇的地方是可以混一些数据很有差异的模型。

关注这个论文的朋友们，欢迎了解一下 [KIDA: Knowledge Inheritance in Dataset Aggregation](https://zhuanlan.zhihu.com/p/477522044)。

我们是在 GNN - 模仿学习 模型中用了一个参数平均技巧。

model soup 这个名字挺好的，一下能联想到斐波那契汤笑话。
