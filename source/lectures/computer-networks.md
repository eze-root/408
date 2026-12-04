---
title: "计算机网络"
date: 2026-12-03
author: "eze-root"
tags: [408, 计算机网络, 专题]
---

# 计算机网络

```{article-info}
:avatar-outline: muted
:author: eze-root updated on
:date: 2026-12-03
:class-container: sd-p-2 sd-outline-muted sd-rounded-1
```

## 试卷分值与题号

- **总分**：25 分（占试卷总分 16.7%）
- **单项选择题**：常规为第 33—40 题，每题 2 分，共 16 分
- **综合应用题**：常规为第 47 题（2014 年为第 43 题 9 分，第 42 题图结构/Dijkstra 主归数据结构；2016 年为第 41 题 9 分；2018 年第 47 题为 7 分，另第 42(3) 题交叉考查 IP 分组 TTL 占 2 分），常年分值为 9 分

## 按专题分册复习

本科目对照 2025 年考纲（补齐物理层接口特性、网络层拥塞控制、静态/动态路由与层次路由，并修正 FTP 主动/被动数据端口说明）与 2009—2026 年全部 **18 道**计算机网络综合应用题，拆分为 **5 个独立专题**：

::::{grid} 1 2 2 2
:gutter: 2

:::{grid-item-card} CN-1 · 体系结构与物理层
:link: cn/arch-physical
:link-type: doc

OSI 与 TCP/IP 模型、时延/带宽/时延带宽积/利用率、奈奎斯特与香农定理、物理层接口特性、编码调制与三种交换方式。

**高频单选题专题**（跨关联 2025·47 卫星时延）
:::

:::{grid-item-card} CN-2 · 数据链路层与局域网
:link: cn/datalink
:link-type: doc

组帧、CRC 与海明码、停等/GBN/SR 滑动窗口、CSMA/CD 与 802.11 CSMA/CA、以太网交换机自学习、VLAN 与 PPP。

**主专题综合题：4 题**（2010·47、2017·47、2022·47、2025·47）
:::

:::{grid-item-card} CN-3 · 网络层编址、转发与路由协议
:link: cn/network
:link-type: doc

IPv4/分片、CIDR 与子网划分、路由聚合与最长前缀匹配、ARP/DHCP/ICMP/NAT、静态/动态与层次路由（RIP/OSPF/BGP）、网络层拥塞控制、IPv6 与 SDN。

**主专题综合题：7 题**（计网第一大高频专题）
:::

:::{grid-item-card} CN-4 · 传输层（UDP 与 TCP）
:link: cn/transport
:link-type: doc

端口与套接字、UDP 首部与校验和、TCP 报文段首部与标志位、三次握手与四次挥手、序号/确认号、流量控制与拥塞控制。

**主专题综合题：4 题**（2012·47、2016·41、2023·47、2026·47）
:::

:::{grid-item-card} CN-5 · 应用层协议与端到端追踪
:link: cn/application
:link-type: doc

C/S 与 P2P、DNS 递归/迭代解析、FTP 控制（21）与主动（20）/被动（临时）数据连接、SMTP/POP3/MIME、HTTP 持久/非持久连接与跨层报文追踪。

**主专题综合题：3 题**（2011·47、2020·47、2021·47）
:::
::::

## 专题与综合应用题总览（18/18）

| 专题编号 | 专题名称 | 主专题综合题（共 18 题） | 跨专题/跨科关联 |
| --- | --- | --- | --- |
| CN-1 | {doc}`体系结构与物理层 <cn/arch-physical>` | 单选题高频考查（0 题单独大题） | 2025·47（卫星链路时延与瓶颈速率） |
| CN-2 | {doc}`数据链路层与局域网 <cn/datalink>` | 2010·47、2017·47、2022·47、2025·47（4 题） | 2025·47（兼考 CIDR 子网划分）、2022·47（兼考 DHCP） |
| CN-3 | {doc}`网络层编址、转发与路由协议 <cn/network>` | 2009·47、2013·47、2014·43、2015·47、2018·47、2019·47、2024·47（7 题） | 2014·42（DS 图存储与 OSPF LSI）、2018·42(3)（TTL） |
| CN-4 | {doc}`传输层（UDP 与 TCP） <cn/transport>` | 2012·47、2016·41、2023·47、2026·47（4 题） | 2012·47（兼考 IP 首部与以太网填充）、2023·47（兼考 FTP） |
| CN-5 | {doc}`应用层协议与端到端追踪 <cn/application>` | 2011·47、2020·47、2021·47（3 题） | 跨 DNS/HTTP/ARP/NAT/交换机自学习 |

相关考纲原文见 {doc}`/resources/exam-syllabus-2025`，逐年题目列表见 {doc}`/labs/training-method`。

```{toctree}
:maxdepth: 1

cn/arch-physical
cn/datalink
cn/network
cn/transport
cn/application
```
