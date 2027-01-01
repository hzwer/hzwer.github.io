# [Wayve 01] ECCV24 MapTracker: 时序一致的高精地图

2024-11-28 · [知乎原文](https://zhuanlan.zhihu.com/p/9502955464)

最近打算了解一下 Wayve 相关的若干篇论文，顺序随缘，下一篇 [[Wayve 02] GAIA-1 自驾场景的视频生成自回归大模型](https://zhuanlan.zhihu.com/p/9605948239)

> 这篇论文介绍了一种名为 MapTracker 的高精地图（HD Map）算法，将地图构建任务视为一个跟踪任务，并利用历史记忆特征来确保随时间重建的一致性。通过将传感器流积累到两个隐表示的内存缓冲区中来工作：1）鸟瞰空间中的光栅隐变量；2）道路元素（如人行横道、车道分隔线和道路边界）上的隐向量。该方法借鉴了跟踪文献中的查询传播范式，显式地将前一帧的跟踪道路元素与当前帧相关联，同时通过融合具有距离步幅选择的隐表示子集来进一步增强时间一致性。一个隐向量隐被解码以重建道路元素的几何形状。

项目主页：[MapTracker: Tracking with Strided Memory Fusion for Consistent Vector HD Mapping](https://link.zhihu.com/?target=https%3A//map-tracker.github.io/)

论文链接：[https://arxiv.org/pdf/2403.15951](https://link.zhihu.com/?target=https%3A//arxiv.org/pdf/2403.15951)

项目主页的视频可以直观看到，这个任务是通过多视角的图片输入，逐帧重建局部地图，同时再合并出全局的地图，MapTracker 主要优势是全局随时间重建的一致性

![](https://pic2.zhimg.com/v2-dee5821e1aae4bbb7b8686e689ab1fe5_r.jpg)

之前这个任务的方案，通常首先逐帧会用检测样式的 transformer（比如 detr） 在每一帧检测出道路元素，然后在聚合多帧信息的时候，用一个 RNN 把历史信息压进一个隐向量里

我理解大部分 video 任务都有这个特点，因为算力基建都是跑单图方便，所以大家都是重单帧/邻帧研究，多帧简单做一下，等着偏工程的团队来填这个坑

## MapTracker

MapTracker 的核心是把两路信息的记忆做好，一路是 以车辆为中心的鸟瞰区域特征，另一路是 道路元素（如人行横道、车道分隔线和道路边界）

主要想法是把历史信息放到一个缓冲区里，而不是寄希望于一个持续更新的隐向量来处理记忆和遗忘，这样做了以后，就可以套用跟踪任务的 查询-传播 范式

### 记忆缓冲区

**鸟瞰记忆**：以本车为坐标中心，用一个 50\*100 空间维度，特征维度 256 的鸟瞰特征表示横向 60m，前后 30 m 的一个区域，记忆缓冲区里放着 20 个这样的特征图

**向量记忆：**就是一组向量，每个一维长度 512 的向量表示一个道路元素，也存 20 组

### 鸟瞰模组

要建立新的一帧的鸟瞰特征，就是把前一帧特征通过仿射变换和插值对齐到本帧坐标，变换没有覆盖的新区域用一个可学习的鸟瞰特征，二个特征做掩码融合

做一下 self-attention，以及和输入图像的特征（ResNet 提取的）做 cross-attention

最后还要和缓冲区里的特征做融合。因为缓冲区的帧太多了，用新提出的 “步幅选择” 的方法，选择车辆位置最接近当前位置的（1m/5m/10m/15m）的四个不相同的记忆和本帧特征过仿射变换 + CNN 融合

得到了本帧特征，一方面可以帮助另一路的向量特征处理，另一方面可以挂上一个语义头来计算损失函数

### 隐向量模组

类似的，要建立新的一帧的隐向量组，要把前一帧的每个隐向量加上自车的位置坐标，过两层 MLP (PropMLP) 对齐到本帧坐标上，合并一些新的可学向量处理新元素

做一下 self-attention，以及和本帧的鸟瞰特征做 cross-attention

同样和缓冲区里被步幅选择出的特征进行融合

最终得到的一组向量元素，保留通过单个全连接层进行分类测试为“正”道路元素

同时为每个道路元素过三层 MLP 回归具体几何形状（具有20个点的多边形曲线，位于BEV坐标系中）

### 训练损失

省略各种加权系数，训练损失有三类：

* 1. BEV损失用于监督鸟瞰视图空间中的光栅化道路元素几何形状的预测。它由两个部分组成：

- Focal损失：用于像素级的分类，鼓励模型在困难样本上进行更好分类。

- Dice损失：用于衡量预测的光栅化掩码和真实掩码之间的相似性，特别是在小目标和不平衡数据的情况下表现良好。

BEV损失的公式为：

![\mathcal{L}_\text{BEV} = \mathcal{L}_\text{focal}(\mathbf{S}(t), \hat{\mathbf{S}}(t)) + \mathcal{L}_\text{dice}(\mathbf{S}(t), \hat{\mathbf{S}}(t))](https://www.zhihu.com/equation?tex=%5Cmathcal%7BL%7D_%5Ctext%7BBEV%7D+%3D+%5Cmathcal%7BL%7D_%5Ctext%7Bfocal%7D%28%5Cmathbf%7BS%7D%28t%29%2C+%5Chat%7B%5Cmathbf%7BS%7D%7D%28t%29%29+%2B+%5Cmathcal%7BL%7D_%5Ctext%7Bdice%7D%28%5Cmathbf%7BS%7D%28t%29%2C+%5Chat%7B%5Cmathbf%7BS%7D%7D%28t%29%29)

其中， ![\mathbf{S}(t)](https://www.zhihu.com/equation?tex=%5Cmathbf%7BS%7D%28t%29) 是预测的光栅化掩码， ![\hat{\mathbf{S}}(t)](https://www.zhihu.com/equation?tex=%5Chat%7B%5Cmathbf%7BS%7D%7D%28t%29) 是真实的光栅化掩码。

* 2. VEC 损失用于监督向量空间中的道路元素几何形状和类别的预测。它基于匹配成本，包括两个部分：

- Focal损失：用于类别预测。

- 线坐标损失：用于几何形状的预测，衡量预测的多边形曲线和真实曲线之间的距离。

VEC损失的公式为：

![\mathcal{L}_\text{track} = \mathcal{L}_\text{focal}(\{ \hat{c}_i\}|_{\boldsymbol{\omega}(t)}, \{ p_i \} ) + \mathcal{L}_\text{line}(\{ \hat{V}_i\}|_{\boldsymbol{\omega}(t)}, \{ V_i \} )](https://www.zhihu.com/equation?tex=%5Cmathcal%7BL%7D_%5Ctext%7Btrack%7D+%3D+%5Cmathcal%7BL%7D_%5Ctext%7Bfocal%7D%28%5C%7B+%5Chat%7Bc%7D_i%5C%7D%7C_%7B%5Cboldsymbol%7B%5Comega%7D%28t%29%7D%2C+%5C%7B+p_i+%5C%7D+%29+%2B+%5Cmathcal%7BL%7D_%5Ctext%7Bline%7D%28%5C%7B+%5Chat%7BV%7D_i%5C%7D%7C_%7B%5Cboldsymbol%7B%5Comega%7D%28t%29%7D%2C+%5C%7B+V_i+%5C%7D+%29)

其中， ![\boldsymbol{\omega}(t)](https://www.zhihu.com/equation?tex=%5Cboldsymbol%7B%5Comega%7D%28t%29) 是预测和真实道路元素之间的最优匹配。

* 3. 变换损失 from StreamMapNet 用来训练 PropMLP

## **一致性矢量高精地图基准**

这部分是在说之前的评测没有充分考虑一致性，因为我也不了解之前的工作，只能翻译一下：

### 4.1 一致性 GT

MapTR 从nuScenes和Agroverse2数据集中创建了矢量HD地图基准，并被许多后续工作采用。然而，人行横道在帧之间被简单地合并，导致不一致。分隔线（对于Agroverse2）也不一致，由于图形跟踪过程的失败。

StreamMapNet 从VectorMapNet 继承了代码，并创建了一个具有更好 GT 的基准，该基准已在 Workshop 挑战赛中使用。然而，仍然存在一些问题。对于Agroverse2，分隔线有时会被拆分为较短的段。对于nuScenes，大型人行横道有时会拆出小环，这些不一致在每帧中随机出现，导致暂时的不一致表示。（附录图 6 有这部分可视化）

我们改进了现有基准的处理代码，以：**增强每帧 GT 的几何形状**，然后**计算它们在帧之间的对应关系**，形成地GT “跟踪”。

**（1）增强每帧几何形状**

继承了MapTR代码库，并进行了两项更改：用StreamMapNet中的处理替换行人区域处理，并通过更多的几何约束进一步提高质量；通过增强图形跟踪算法以处理原始注释的噪声，在分隔线处理中强制执行时间一致性（仅适用于Agroverse2）。

**（2）形成跟踪**

给定每帧道路元素几何形状，我们通过解决每对相邻帧之间的最优二分匹配问题来建立道路元素的对应关系。成对的对应关系被链接以形成道路元素的跟踪。匹配分数的定义如下。道路元素几何形状要么是多边形曲线，要么是环。我们根据车辆运动将元素几何形状从较旧的帧转换到较新的帧，然后以一定的粗细将 两个曲线/环 光栅化为实例掩码。它们的交并比是匹配分数。

### 4.2 一致性感知的mAP指标

标准的mAP指标不惩罚暂时不一致的重建。我们在每个帧中独立地使用Chamfer距离匹配重建的道路元素和 GT，如标准mAP过程，然后使用以下检查删除暂时不一致的匹配：

首先，对于不预测跟踪信息的基线方法，我们使用与获取 GT 时间对应关系相同的算法形成重建道路元素的跟踪（附录中还扩展了算法以通过权衡速度来重新识别丢失的元素）。接下来，定义“祖先”为属于先前帧中同一跟踪的道路元素。从序列开始，如果它们的任何祖先不是匹配项，我们将删除每帧匹配（重建和 GT 元素）。然后使用剩余的暂时一致匹配计算标准mAP。

我理解是在计算 mAP 的时候，更严格地要求匹配是跨帧连续的。

![](https://pic4.zhimg.com/v2-3347011416b01caf57ab4e8c6d2ed2f1_r.jpg)

nuscenes，Argoverse2 的图省略

总之就是为了更突出帧间一直的效果，以证明记忆模块的有效性，我批注了一下方便阅读图

### 更多分析

**地理不重叠的测试**

nuScenes 和 Agroverse2 数据集的官方训练/测试拆分在地理上有重叠（即，相同的道路在训练和测试中都出现

在 StreamMapNet 重新划分的数据集上，MapTracker 也表现很好

但是各方法在 nuScenes 的性能都会下降，检查发现虽然道路元素的检测成功，但是坐标回归误差较大

**消融研究**

![](https://pic1.zhimg.com/v2-cea065b4761d6d5db0c5d0d2f318e992_r.jpg)

以上 Embed 的意思是说还是用以往的 RNN 方法，用一个隐空间存记忆

![](https://pic1.zhimg.com/v2-494a0d1e5629ec7f2a6bd87db75d84ce_r.jpg)

对于步幅选取，全选的很远比没记忆还差
