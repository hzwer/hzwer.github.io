# [大模型 48] LLM-agent RL 来点 GRPO 改进 - GiGPO

2025-06-23 · [知乎原文](https://zhuanlan.zhihu.com/p/1919441596325277760)

专栏上期：[[大模型 47] 2025 年大模型的编程竞赛水平 LivecodebenchPro](https://zhuanlan.zhihu.com/p/1919061383212933590)

论文链接：[https://arxiv.org/pdf/2505.10978](https://link.zhihu.com/?target=https%3A//arxiv.org/pdf/2505.10978)

一篇 GRPO 在环境交互任务上的小 trick：如果环境状态不多，agent 会频繁访问相同状态，可以在它们之间计算 step-level 优势函数

### 介绍

> 摘要：基于群体的强化学习（RL）的最新进展推动了前沿大型语言模型（LLMs）在单轮任务（如数学推理）中的应用。然而，它们在长时序LLM代理训练中的可扩展性仍然有限。与静态任务不同，代理-环境交互在许多步骤中展开，并且通常产生稀疏或延迟的奖励，使得跨单个步骤的信用分配变得更加具有挑战性。在这项工作中，我们提出了**群体内群体策略优化（GiGPO）**，这是一种新颖的RL算法，它实现了对LLM代理的细粒度信用分配，同时保留了基于群体的RL的吸引人的特性：无评论家、低内存和稳定的收敛性。GiGPO引入了一种两级结构来估计相对优势：  
> **在情节级别**，GiGPO基于完整的轨迹组计算宏观相对优势。  
> **在步骤级别**，GiGPO引入了一种锚定状态分组机制，通过识别跨轨迹的重复环境状态来追溯性地构建步骤级组。源自相同状态的动作被分组在一起，从而实现微观相对优势估计。  
> 这种层次结构有效地捕获了全局轨迹质量和局部步骤有效性，而无需依赖辅助模型或额外的回放。我们使用Qwen2.5-1.5B-Instruct和Qwen2.5-7B-Instruct在两个具有挑战性的代理基准测试ALFWorld和WebShop上评估了GiGPO。至关重要的是，GiGPO提供了细粒度的每步信用信号，并在ALFWorld上实现了超过12%的性能提升，在WebShop上实现了超过9%的性能提升，超过了GRPO基线：同时保持相同的GPU内存开销，相同的LLM回放，并且几乎没有额外的时间成本。

大模型强化学习一直让人觉得迷之能work，动辄上万个决策步，仅靠一个稀疏奖励来训

总让人觉得算法上应该做点什么，这一篇给了一个多轮交互场景下比较适用的，基于状态分组的相对优势计算

目标就是论文第二页的这句话：

> 我们能否保留住GRPO等group-based RL方法的**critic-free、低显存、稳定的优点**，又能为LLM agent的多轮训练引入更加**细粒度**的每一步的advantage呢？

状态分组在一些场景是可行的：我们在 RL 训练的时候，会对同一个环境采样一批 rollout，它们很可能包含很多相同的状态（如果任务本身的状态数不是非常大），本文将这些状态称为 anchor state，然后把同一个状态的不同决策聚合起来进行不同决策的优劣比较

![](https://pic3.zhimg.com/v2-d269deee30020ed2691ae2da19099ab8_r.jpg)

直观来看一个例子

![](https://picx.zhimg.com/v2-5dbbeab041228fb4f835848ae7265fc9_r.jpg)

在轨迹 ![\tau_1](https://www.zhihu.com/equation?tex=%5Ctau_1)中，agent 首先选择了 第二个商品（2nd Item），这是一个错误选择，然后返回上一页，选择了 第一个商品（1st Item），这是正确选择，从而成功完成了任务。由于折扣奖励的影响，较早的那个错误动作（2nd Item）其折现回报会比后续正确动作（1st Item）更低。  
在轨迹![\tau_2](https://www.zhihu.com/equation?tex=%5Ctau_2)中，agent 选择点击 下一页，但最终没有找到目标，任务失败，没有获得奖励。

将这些动作按照它们所处的相同状态聚合为一个组后，GiGPO 会为这些动作计算各自的相对优势值，并给出一个偏好排序：  
![A^S(\textit{1st Item})>A^S(\textit{2nd Item})>A^S(\textit{Next Page})](https://www.zhihu.com/equation?tex=A%5ES%28%5Ctextit%7B1st+Item%7D%29%3EA%5ES%28%5Ctextit%7B2nd+Item%7D%29%3EA%5ES%28%5Ctextit%7BNext+Page%7D%29)

形式化地说，两层奖励估计：  
\* 第一层是 episode-level advantage，就是原来的 GRPO：![A^E(\bm{\tau}_i)=\frac{R(\bm{\tau}_i) - \text{mean}\bigl(\{R(\bm{\tau}_j)\}_{j=1}^N\bigr)}{F_{\text{norm}}\bigl(\{R(\bm{\tau}_j)\}_{j=1}^N\bigr)}](https://www.zhihu.com/equation?tex=A%5EE%28%5Cbm%7B%5Ctau%7D_i%29%3D%5Cfrac%7BR%28%5Cbm%7B%5Ctau%7D_i%29+-+%5Ctext%7Bmean%7D%5Cbigl%28%5C%7BR%28%5Cbm%7B%5Ctau%7D_j%29%5C%7D_%7Bj%3D1%7D%5EN%5Cbigr%29%7D%7BF_%7B%5Ctext%7Bnorm%7D%7D%5Cbigl%28%5C%7BR%28%5Cbm%7B%5Ctau%7D_j%29%5C%7D_%7Bj%3D1%7D%5EN%5Cbigr%29%7D) .

\* 第二层是 Step-level Advantage，把同一环境状态的所有 (action, reward) 对用 hash 聚合成 ![G^S(\tilde{\bm{s}})=\bigl\{\bigl(\bm{a}^{(i)}_t, r^{(i)}_t\bigr)\;\bigm|\; \bm{s}^{(i)}_t=\tilde{\bm{s}},\;1 \le i \le N,\;1 \le t \le T \bigr\}.](https://www.zhihu.com/equation?tex=G%5ES%28%5Ctilde%7B%5Cbm%7Bs%7D%7D%29%3D%5Cbigl%5C%7B%5Cbigl%28%5Cbm%7Ba%7D%5E%7B%28i%29%7D_t%2C+r%5E%7B%28i%29%7D_t%5Cbigr%29%5C%3B%5Cbigm%7C%5C%3B+%5Cbm%7Bs%7D%5E%7B%28i%29%7D_t%3D%5Ctilde%7B%5Cbm%7Bs%7D%7D%2C%5C%3B1+%5Cle+i+%5Cle+N%2C%5C%3B1+%5Cle+t+%5Cle+T+%5Cbigr%5C%7D.) 这一步是完全离线的。然后计算每一步的折扣奖励： ![R_t^{(i)}=\sum\nolimits_{k=t}^{T}\gamma^{\,k - t}\, r_{k}^{(i)}](https://www.zhihu.com/equation?tex=R_t%5E%7B%28i%29%7D%3D%5Csum%5Cnolimits_%7Bk%3Dt%7D%5E%7BT%7D%5Cgamma%5E%7B%5C%2Ck+-+t%7D%5C%2C+r_%7Bk%7D%5E%7B%28i%29%7D)，并对每一个 step-level group 做归一化得到细粒度的advantage信号： ![A^S(\bm{a}_t^{(i)}) = \frac{R_t^{(i)} - \text{mean}\left( \bigl\{ R_t^{(j)} \bigm| (\bm{a}_t^{(j)}, R_t^{(j)}) \in G^S(\tilde{\bm{s}})\bigr\}\right)}{F_{\text{norm}}\left( \bigl\{ R_t^{(j)} \bigm| (\bm{a}_t^{(j)}, R_t^{(j)}) \in G^S(\tilde{\bm{s}}) \bigr\} \right)}.](https://www.zhihu.com/equation?tex=A%5ES%28%5Cbm%7Ba%7D_t%5E%7B%28i%29%7D%29+%3D+%5Cfrac%7BR_t%5E%7B%28i%29%7D+-+%5Ctext%7Bmean%7D%5Cleft%28+%5Cbigl%5C%7B+R_t%5E%7B%28j%29%7D+%5Cbigm%7C+%28%5Cbm%7Ba%7D_t%5E%7B%28j%29%7D%2C+R_t%5E%7B%28j%29%7D%29+%5Cin+G%5ES%28%5Ctilde%7B%5Cbm%7Bs%7D%7D%29%5Cbigr%5C%7D%5Cright%29%7D%7BF_%7B%5Ctext%7Bnorm%7D%7D%5Cleft%28+%5Cbigl%5C%7B+R_t%5E%7B%28j%29%7D+%5Cbigm%7C+%28%5Cbm%7Ba%7D_t%5E%7B%28j%29%7D%2C+R_t%5E%7B%28j%29%7D%29+%5Cin+G%5ES%28%5Ctilde%7B%5Cbm%7Bs%7D%7D%29+%5Cbigr%5C%7D+%5Cright%29%7D.)

两个部分最终融合为完整的 advantage： ![ A(\bm{a}_t^{(i)}) = A^E(\bm{\tau}_i) + A^S(\bm{a}_t^{(i)})](https://www.zhihu.com/equation?tex=+A%28%5Cbm%7Ba%7D_t%5E%7B%28i%29%7D%29+%3D+A%5EE%28%5Cbm%7B%5Ctau%7D_i%29+%2B+A%5ES%28%5Cbm%7Ba%7D_t%5E%7B%28i%29%7D%29)

### 实验

做两个任务，ALFWorld 是模拟家庭操作任务，WebShop 是网页搜索交互任务

GiGPO 只需要很小的改动就有不错的提升，而且几乎没有其它额外开销

![](https://pic1.zhimg.com/v2-01988bcd5331caba213422c5c4ffdc08_r.jpg)

消融实验就是把两个优势函数的分量去掉其中一个

![](https://pic4.zhimg.com/v2-ecec524146cf950b1a34589c1d3cd959_r.jpg)![](https://pic3.zhimg.com/v2-3f50b6249df5c16718a0d2f67295322e_r.jpg)

训练过程中有超过 65% 的状态在多个 trajectory 中被重复访问，这使得 step-level 分组成为可能，且随着训练推进，策略逐渐收敛，step-group 的大小也逐渐从早期的高度重复变得更加聚合合理，这一点也说明 GiGPO 的结构能够与 agent 的学习动态自然适配。

性能分析上，显然这个操作非常简单所以没什么开销

附录中展现了一些其它小任务

![](https://pic2.zhimg.com/v2-cc70b2ebb032abfe5322899937949b8b_r.jpg)

### 结论与局限性

> 在本工作中，我们提出了 GiGPO，这是一种新颖的基于群体的强化学习算法，旨在解决长时域 LLM 代理训练中的信用分配难题。GiGPO 引入了分层优势估计，能够在保留基于群体的强化学习的效率和稳定性的同时，实现精细的逐步信用分配。通过回溯地将跨轨迹的相同状态的步骤进行分组，它在不增加额外 LLM 滚出或 GPU 内存开销的情况下实现了这一点。在 ALFWorld 和 WebShop 两个复杂环境中的实证评估表明，GiGPO 显著优于基于提示的代理和之前的强化学习方法。  
> GiGPO 的一个潜在局限性是其依赖于状态匹配来构建锚点分组。在高度复杂的环境中，由于噪声或细微差异，可能难以检测到相同的状态。尽管如此，GiGPO 仍然保留了一个强大的性能下限：在极端情况下，如果轨迹之间没有状态重复（即 AS = 0），它自然退化为 GRPO，保留了 GRPO 在信用分配中的有效性和稳定性。然而，我们建议了一个更健壮的解决方案：通过嵌入或近似匹配引入状态相似性，这可以更好地捕捉结构上等价的状态。我们将这种探索留作未来工作的一个有前景的方向。

在这篇针对的这个任务上，确实是一个合理的做法，但正如作者说，现在直接匹配状态能适用的场景并不多
