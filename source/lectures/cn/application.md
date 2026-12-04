---
title: "CN-5 · 应用层协议与端到端追踪"
date: 2026-12-03
author: "eze-root"
tags: [408, 计算机网络, 应用层, DNS, HTTP, FTP]
---

# CN-5 · 应用层协议与端到端追踪

```{article-info}
:avatar-outline: muted
:author: eze-root updated on
:date: 2026-12-03
:class-container: sd-p-2 sd-outline-muted sd-rounded-1
```

返回 {doc}`计算机网络总览 <../computer-networks>` · 对照 {doc}`2025 年考纲 </resources/exam-syllabus-2025>`

## 一、考纲知识点清单

1. **网络应用模型**：客户/服务器（C/S）模型与对等（P2P）模型（文件分发耗时比较）。
2. **核心应用层协议**：
   - **DNS**（基于 UDP 53 端口，层次域名空间、根/顶级/权威/本地域名服务器、递归查询与迭代查询）；
   - **FTP**（基于 TCP，带外控制：控制连接使用服务器 **21 端口**且全程保持打开；数据连接在**主动模式 PORT** 下由服务器 **20 端口**发起，在**被动模式 PASV** 下由客户端连接服务器通告的**临时端口**，每次传完文件即关闭）；
   - **电子邮件**：用户代理、邮件服务器、SMTP（推协议，TCP 25，仅支持 7 位 ASCII）、MIME（多用途扩展）、POP3（TCP 110）/IMAP；
   - **WWW 与 HTTP**（基于 TCP 80 端口，无状态、Cookie，HTTP/1.0 非持久连接 vs HTTP/1.1 持久非流水线/流水线连接 RTT 计算）。

## 二、历年全部 3 道主专题综合应用题

| 年份·题号 | 分值 | 考查内容摘要 | 跨专题关联 |
| --- | --- | --- | --- |
| **2011·47** | 9 分 | **Web 访问跨层分析与 HTTP/1.1 RTT**：解析 Web 服务器 IP 与默认网关 MAC、ARP 广播封装、HTTP/1.1 持久非流水线连接获取网页及嵌入对象所需 RTT、路由器转发时改写的 IP 首部字段（TTL、校验和、可能分片字段）。 | {doc}`CN-2 链路层 <datalink>` · {doc}`CN-3 网络层 <network>` |
| **2020·47** | 9 分 | **内外网 Web 访问、NAT 与端到端 IP 追踪**：分析内网/外网主机访问 Web 服务器所需网络配置（含 NAT 端口映射），以及分组 P 经路由器 R3、R2 转发前后的源/目的 IP 变化。 | {doc}`CN-3 网络层 <network>` |
| **2021·47** | 9 分 | **DNS 逐层封装、交换机自学习与 ARP 广播**：追踪 H1 访问 Web 时 DNS 请求的 UDP/IP/以太网逐层封装、$t_1$ 时刻交换机 S 的自学习转发表项以及同局域网主机 H2 可收到的广播帧（ARP）。 | {doc}`CN-2 链路层 <datalink>` · {doc}`CN-3 网络层 <network>` |
