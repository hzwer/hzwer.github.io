# PyTorch 有哪些坑/bug？

2018-06-30 · [知乎原文](https://www.zhihu.com/answer/430612817)

一个网络复制另一个的结构，参数，对于一个输入给出了不同的输出

仿佛见了鬼

最后发现是 BN 层有 register\_buffer，复制含 BN 的网络不止要复制参数

![](https://picx.zhimg.com/v2-3e5e9914fb2bc3c5357b062673497cc7_r.jpg)
