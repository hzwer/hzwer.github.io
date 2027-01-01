# Deepmind 扩散模型降维打击光流插帧？Video Interpolation with Diffusion Models

2024-05-11 · [知乎原文](https://zhuanlan.zhihu.com/p/697191570)

论文链接：[Arxiv](https://link.zhihu.com/?target=https%3A//arxiv.org/pdf/2404.01203)，这篇和 [FILM 插帧](https://link.zhihu.com/?target=https%3A//arxiv.org/abs/2202.04901) 有一个共同作者是 [Eric Tabellion](https://link.zhihu.com/?target=https%3A//scholar.google.com/citations%3Fuser%3DNisELjEAAAAJ%26hl%3Dzh-CN%26oi%3Dsra)

demo: [Video Interpolation With Diffusion Models](https://link.zhihu.com/?target=https%3A//vidim-interpolation.github.io/)

前几个月我参与写了一篇视频预测 survey：[A Survey on Video Prediction: From Deterministic to Generative Approaches](https://link.zhihu.com/?target=https%3A//scholar.google.com/citations%3Fview_op%3Dview_citation%26hl%3Dzh-CN%26user%3DzJEkaG8AAAAJ%26citation_for_view%3DzJEkaG8AAAAJ%3AWp0gIr-vW9MC)，感觉 low-level 的科研近年有这样的趋势，与其在 psnr 指标上卷生卷死，折腾模型设计工艺，不如用 diffusion 大力出奇迹，来几个惊艳 demo。以前我们做插帧的，都是奔着 4K30FPS 去压榨小模型的潜能，伴随着 AIGC 的发展，也真给插帧找到了三五秒计算一张图的应用场景。

太长不看：本文提出了一种针对视频插帧的联扩散模型，虽然指标上看起来没有明显提升，模型参数量高两个数量级，但是能解非常难的场景，用户强烈偏好。  
主要技术点：把插帧分成小图插帧和超分两个扩散模型，精细设计给视频模型条件帧的方式

[跃问版总结](https://link.zhihu.com/?target=https%3A//stepchat.cn/share/100521339774787584)

非线性复杂场景插帧：

![](https://pic4.zhimg.com/v2-354eedb5f517d25205ac0f9c0bb43323_r.jpg)

一般基于光流的插帧，需要用卷积进行前后帧的匹配，如果说物体形变 / 生灭程度大，或者移动距离很大，模型出的解要不然是波浪，要不然就模糊掉，比如上图车的后轮，人腿这些。

扩散模型生成的多帧之间的一致性也挺好：

![](https://pic3.zhimg.com/v2-2be466b6c69c6b9b3b3659edf60a25d8_r.jpg)

### 模型设计

作者说本来想造一个端到端的直接生成 9 个 128 x 128 视频帧的模型，但是很难训好，于是改成了分开训两个模型，一个从 2 x 64 x 64 -> 7 x 64 x 64，再有一个从 7 x 64 x 64 加上头尾帧 256 x 256 的输入，产出 7 x 256 x 256，具体设计基本借鉴了 Cascaded Diffusion Models：

![](https://pic1.zhimg.com/v2-ae056521ac4add9784d151865fff68ca_r.jpg)

这里作者强调，在插帧场景下，给视频生成类模型加条件帧的方式，是在时间维度上把头尾帧放进去并为它们设置假的 noise level，这是一种无参数的方法，以前的工作会以 attention 的方式或者拼接到 channel 维的方式加到扩散模型网络里，效果都不好

作者还用了 [Classifier-free diffusion guidance](https://zhuanlan.zhihu.com/p/640631667) Trick，对条件帧需要特别处理一下

训练目标函数：

![](https://pic2.zhimg.com/v2-587fcbba90e456065742476845f7f813_r.jpg)

作者训扩散模型使用了 WebVid 数据集和一些内部数据集，基础模型训了 500k 步，超分部分训练了 200k 步（有没有懂哥告诉我这是多少算力）

### 实验结果

![](https://pica.zhimg.com/v2-1b60b55f3a8976b20bddef89344f8812_r.jpg)

作者考虑了中间帧插帧和插多帧的两种情况，作者解释说关于 UCF101，RIFE 在大量简单场景上做得好所以 FID 低一些，但是考虑多帧时，RIFE 的多帧一致性会比较差

人类偏好：

![](https://pic3.zhimg.com/v2-982c0a9c9b4f9f2b8e389dbae7e0a196_r.jpg)

比起先前方法随着样本难度增加崩的厉害，级联扩散模型应该鲁棒很多，所以人类偏好强烈。

为了进一步证实 VIDIM 的效果，作者构建了一种 naive 的扩散模型，做法是训练一个和 VIDIM 超参数类似的视频生成模型，在做插帧生成的时候，每一个降噪步把头尾帧替换成待插帧的帧加上噪声：at every denoising step, we replace the start and end frame of the predicted x with the conditioning frames, add noise again and repeat

![](https://pic1.zhimg.com/v2-c7188187c09ce4016207a6f4b38f45a8_r.jpg)

给超分模型加参数量，可以明显提升细节生成水平：

![](https://pica.zhimg.com/v2-7c4c4441945d179060ee73023c196ba4_r.jpg)

扩大基础模型和超分尺寸都会有提高指标的效果：

![](https://pic3.zhimg.com/v2-841e5202f5e14deb5e75a54e1b7f2b10_r.jpg)
