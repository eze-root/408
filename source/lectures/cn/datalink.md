---
title: "CN-2 · 数据链路层与局域网"
date: 2026-12-03
author: "eze-root"
tags: [408, 计算机网络, 数据链路层, 滑动窗口, CSMA]
---

# CN-2 · 数据链路层与局域网

```{article-info}
:avatar-outline: muted
:author: eze-root updated on
:date: 2026-12-03
:class-container: sd-p-2 sd-outline-muted sd-rounded-1
```

返回 {doc}`计算机网络总览 <../computer-networks>` · 对照 {doc}`2025 年考纲 </resources/exam-syllabus-2025>`

## 一、考纲知识点清单

1. **组帧与差错控制**：字符计数、字节填充、零比特填充（`01111110` 逢五插零）、违规编码；奇偶校验、CRC 循环冗余校验（模 2 除，参见 `2023·37`）、海明码纠错（$2^r \ge k + r + 1$，最小海明距离 $d$ 可检 $d-1$ 位错、纠 $\lfloor(d-1)/2\rfloor$ 位错）。
2. **可靠传输与流量控制**：停止-等待（SW）、后退 $N$ 帧（GBN：$W_T \le 2^n - 1, W_R = 1$）、选择重传（SR：$W_T + W_R \le 2^n, W_T \le 2^{n-1}$）；最大信道利用率 $U = \min\!\left(1,\ \dfrac{W_T \cdot T_{\text{data}}}{T_{\text{data}} + \text{RTT} + T_{\text{ack}}}\right)$。
3. **介质访问控制（MAC）**：信道划分（FDM/TDM/WDM/CDM）；随机访问（ALOHA、CSMA、**CSMA/CD** 争用期 $2\tau$ 与最小帧长 $L_{\min}=2\tau\cdot R$、二进制指数退避；**IEEE 802.11 CSMA/CA** 与 RTS/CTS、帧间间隔 SIFS/DIFS、无线帧三个地址字段）。
4. **局域网与广域网**：以太网 MAC 帧（最小 64 B，数据字段 46～1500 B）、以太网交换机自学习转发表（隔离冲突域、不隔离广播域）、VLAN（隔离广播域）、PPP 协议。

## 二、历年全部 4 道主专题综合应用题

| 年份·题号 | 分值 | 考查内容摘要 | 跨专题关联 |
| --- | --- | --- | --- |
| **2010·47** | 9 分 | **CSMA/CD 碰撞检测与有效吞吐**：两站检测碰撞的最短与最长时延、逐帧确认机制下的有效数据吞吐率计算。 | — |
| **2017·47** | 9 分 | **GBN 双向捎带确认滑动窗口**：追踪双向帧序号与确认号序列、确定新发与重发帧、计算发送窗口上限与最大信道利用率。 | — |
| **2022·47** | 9 分 | **交换机/集线器、DHCP 与 802.11 帧**：设备选型（交换机 vs 集线器）、冲突域最大距离、DHCP Discover 广播转发及 802.11 无线帧地址 1/2/3 字段填写。 | {doc}`CN-3 网络层 <network>` |
| **2025·47** | 9 分 | **卫星链路、GBN 窗口与 VLSM 子网划分**：同步卫星双跳单向传播时延 $0.24\text{ s}$ 与总上传耗时 $0.40\text{ s}$、GBN 最小窗口 $W\ge 8$ 与 4 位序号、以及生活区 `/25` 与管理/作业区 `/26` 子网划分。 | {doc}`CN-1 物理层 <arch-physical>` · {doc}`CN-3 网络层 <network>` |
