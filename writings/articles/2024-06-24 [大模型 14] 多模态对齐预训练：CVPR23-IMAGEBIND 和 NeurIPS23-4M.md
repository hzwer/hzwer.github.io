# [大模型 14] 多模态对齐预训练：CVPR23-IMAGEBIND 和 NeurIPS23-4M

2024-06-24 · [知乎原文](https://zhuanlan.zhihu.com/p/704700678)

接上一篇文章：[[大模型 13] 偏好学习新作，ODPO 和 SimPO](https://zhuanlan.zhihu.com/p/700076035)，下一篇 [如何评价UC伯克利提出的LVM，计算机视觉的GPT时刻来了吗？](https://www.zhihu.com/question/633213568/answer/3549890591)相关 AI 总结由[跃问](https://link.zhihu.com/?target=https%3A//yuewen.cn/chats/new)生成。

[CLIP 统一图文给我们带来了很多新的应用](https://www.zhihu.com/question/438649654/answer/2381466612)，后续论文有很多统一更多模态的尝试

### CVPR23 - IMAGEBIND: One Embedding Space To Bind Them All

论文链接：[https://arxiv.org/pdf/2305.05665](https://link.zhihu.com/?target=https%3A//arxiv.org/pdf/2305.05665)

![](https://pica.zhimg.com/v2-12a566e2e567ac47690dc80aa50b0842_r.jpg)

天然存在的对齐数据有 图片-文本对（CLIP），图像-深度传感器，带声音的视频，热力图像，带 IMU 的第一人称视频。当把这些成对数据嵌入到同一个表征空间后，图片模态就成为了它们之间的桥梁。

这篇论文做的模态有七种：图片、视频、文本、声音、深度图、热力图、IMU（惯性测量单元）

![](https://pic4.zhimg.com/v2-5d0b94a65c7c8eedc39c9e5fb83146f1_r.jpg)

这篇工作知乎评论普遍说创新不足，作为 CVPR23 的工作，虽然性能没卷透，但是把图片模态为核心这个故事讲圆，一年多也 400+ 引用了

## 背景知识

通过使用相关示例（正例）和不相关示例（负例）的对子进行对比学习，可以**对齐特定模态对**，如（图像，文本）、（音频，文本）、（图像，深度）、（视频，音频）等。然而，在每种情况下，我们只能使用相同的模态对进行训练和评估嵌入空间。

CLIP 通过一个对齐的（图像，文本）嵌入空间，展示了“基于文本提示的零样本分类”能力。举个例子，我们只要测量一张图片的特征和文本“香蕉”的特征距离，就能知道这张图片的内容和香蕉的关系。

要为其他模态解锁这种“基于文本提示的零样本分类”，需要使用配对的文本数据进行特定的训练，例如（音频，文本）或（点云，文本）。而这种数据并不多，本文 IMAGEBIND 方法为没有配对文本数据的模态解锁了零样本分类。

### 不同模态向图片绑定

用 CLIP/OpenCLIP 对图片（也包括像图片的热力、深度模态）或文本进行编码，然后将它们的特征使用 InfoNCE 损失进行训练

即使只使用（I， M1）和（I， M2）对进行训练，也能涌现出对齐两个模态对（M1， M2）的能力。这使 IMAGEBIND 能够执行各种零样本和跨模态检索任务，而无需为它们进行训练。在音频分类和检索基准上，IMAGEBIND 的零样本分类性能与使用直接音频-文本监督训练的专家模型相当或超过。

### 实现细节

所有模态编码器都用 Transformer 架构

视频取间隔两秒的两帧进 ViT（感觉浪费），音频用 128 梅尔谱将 16kHz 的两秒音频转频谱图，热力和深度图看成单通道图片，IMU 使用 5 秒 2K 个读数，用一维卷积处理，文本用 CLIP 的编码器

不同模态使用不同的编码器，并且各单独用线性映射投影为 d 维

作者用预训练的 ViT-H 630M 和 OpenCLIP 302M 做编码器编码图片和文本，热力图和深度图用 ViT-B 和 ViT-S

因为作为核心的图片编码器是冻住的，所以看起来其它每一模态可以完全分开预训练，只在评测的时候合起来用

### 数据来源

(video, audio) 来自 Audioset 的 2M 视频，每段 10 秒  
(image, depth) 来自 SUN RGB-D 的 5K 图片，复制 50x 训练  
(image, thermal) 来自 LLVIP 的 12K 图片，复制 50x 训练  
(video, IMU) 来自 Ego4D，有 9.6k 视频，作者采样了 51w 个每个长 5s 的片段

### 评测

![](https://pic3.zhimg.com/v2-79f9354647a01fbcdaefb2f5e6d0e276_r.jpg)

**涌现出的零样本分类能力：**IMAGEBIND 对齐了各种模态，并将与图像相关的文本监督隐式地转移到其他模态，例如音频，而且显示出对于非视觉模态（如音频和 IMU）的强大对齐能力。

![](https://pic2.zhimg.com/v2-b73ced9060c825d872cd3fe52b8cfc3d_r.jpg)

即使没有特别训练过（音频、文本）对，IMAGEBIND 在音频分类和检索任务上达到了最好的性能。

![](https://pic1.zhimg.com/v2-e0296a0ac2c91fb33be9ce81baff1f38_r.jpg)

只使用音频，IMAGEBIND 在视频检索上也很能打，将音频和视频模态结合起来，进一步提高了性能。

![](https://picx.zhimg.com/v2-1152bf0f085ab17a4994540e186ad10b_r.jpg)

少样本微调线性分类器的实验（为了证明各模态的表征能力）：左图是 audio 分类，右图是 depth 分类结果。提取出各自的 feature 再训一个线性分类器，在不同的少样本配置下都取得了很不错的结果。

### 消融实验

IMAGEBIND 的核心思想是将所有模态的嵌入与图像的嵌入对齐，所以图片编码器是核心，以下展示只变大图像 编码器（从更强的 CLIP 初始化），相当于其它模态往一个更好的图像嵌入去对齐，可以得到更好的效果。

![](https://pic4.zhimg.com/v2-0d7de0f8a1f89c8845796a7ab2e1f413_r.jpg)

其它消融都是比较细节的内容， (d)：训（图片，深度）对齐时，对图片用强数据增广可以略微提高深度分类的准确率，但是训（图片，音频）对齐的时候则会大幅掉点。（e) 作者试了一种 CMC 的将图片、深度分别裁剪的关联数据构造方式，发现比对齐裁剪差很多，在 (g) 中声音和视频构造关联数据时时序对齐也会更好

![](https://picx.zhimg.com/v2-30f1a0b28048f23b4da1c4d3483a64ff_r.jpg)![](https://pic1.zhimg.com/v2-7de6fdd79045ca5a3400ddb2a123eab4_r.jpg)

因为深度相关数据集小，所以深度编码器用个小的反而好，而音频编码器容量大了会更好

![](https://pic4.zhimg.com/v2-fa0ed6529ec19ee9676d35e79ca50523_r.jpg)

IMAGEBIND 方法也可以用来评估已有的视觉编码器的能力，比如 DINO 和 DeiT

## NeurIPS23 - 4M: Massively Multimodal Masked Modeling

论文链接：[https://arxiv.org/pdf/2312.06647](https://link.zhihu.com/?target=https%3A//arxiv.org/pdf/2312.06647)

![](https://pic1.zhimg.com/v2-cca1c9fbd3e6910005c5ddd92367fadc_r.jpg)

NLP 在原始文本上进行大规模预训练，就能自然增强各种多任务的能力，而在图像像素上进行预训练却不能复制这种成功，本文尝试通过大规模多模态任务的训练，来获得类似于大语言模型的开箱即用的能力。

![](https://pic4.zhimg.com/v2-f664ccafd2d392bbe59e673f4682df33_r.jpg)

本文看重的任务有两类，一种是经典的“提取/估计”视觉任务，如表面法线估计、深度估计、语义分割、目标检测等，另一种是各种模态的条件生成和编辑。

这篇和 IMAGEBIND 的一个显著不同是：选择把不同模态全部混合起来训练一个 Transformer，混合方法是把不同模态都变成 token（各模态各自词表），这样在各模态完全共享参数的 Transformer 外就没有麻烦的编解码器需要跟着训练。而且全变成 token 以后也不需要为每类任务定制损失函数了，全用交叉熵就行。

实际上考虑的模态有语义相关（检测框，摘要、语义分割，CLIP）和几何相关（深度，法向量）还有原始 RGB。检测框变成 token 用的是 [Pix2Seq](https://www.zhihu.com/question/488484847/answer/2135792502) 的方法（一个框对应五个 token，包含一个类别和四个离散化的坐标）。

至于如何获得这么多多模态的数据，使用的是 CC12M，这个数据集本来包含了大量图片文本对，然后对图片用各种现成的模型打伪标签，具体在附录 B.1 里面，拿各领域 SoTA 去打标。

网络结构借用的是 [MaskGIT](https://link.zhihu.com/?target=https%3A//yuewen.cn/share/112673425736404992%3Futm_source%3Dzsc_zhihu%26utm_content%3Dweb_linkcopy)，它可以每次迭代出整个图的所有 token，但只保留一部分最好的。

![](https://pic4.zhimg.com/v2-a5176e27689b1ff40625faa198e5bdd3_r.jpg)

从描述看，白底的输入应该是带了 modality and positional information，从而明确做的补全任务类型，除了 MaskGit 的解码头，还有自回归出 caption 的头

### 实验

![](https://pic4.zhimg.com/v2-a96f78377f1ec5a3aa4fbecbba240fb3_r.jpg)

做图像预训练的 paper 必有的部分，接输出头在下游任务上微调，总体挺强

![](https://pic4.zhimg.com/v2-b82651abe907045d229f87b1ba7190a7_r.jpg)

这部分展示了当生成模型能理解框、depth 时，相当可玩，而且 4M 让生成的图像自动合理：

![](https://pic3.zhimg.com/v2-aea9fe6e9bce7ce1516b8b344f891f46_r.jpg)

左图展示了一个盆栽能非常正常地融入场景，右图是改变地面的类别，生成图片的其它部分也会跟着改变

### 消融实验

![](https://pic4.zhimg.com/v2-c2ae63988c5a5295906b84d32a4843cf_r.jpg)

作者想说明，未知下游任务，All->All 是最通用的预训练范式，不过看起来 ->Geometric 也挺好的

![](https://pic4.zhimg.com/v2-faa66c2b631c09791fca85407688c607_r.jpg)

input token 和 target token 的长度并不是越多越好的

4M 表现出比较好的放缩性质，它的性能会随着模型大小，训练轮数和数据集大小的变大而变好
