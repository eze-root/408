---
title: "CN-4 · 传输层（UDP 与 TCP）"
date: 2026-12-03
author: "eze-root"
tags: [408, 计算机网络, 传输层, TCP, 拥塞控制]
---

# CN-4 · 传输层（UDP 与 TCP）

```{article-info}
:avatar-outline: muted
:author: eze-root updated on
:date: 2026-12-03
:class-container: sd-p-2 sd-outline-muted sd-rounded-1
```

返回 {doc}`计算机网络总览 <../computer-networks>` · 对照 {doc}`2025 年考纲 </resources/exam-syllabus-2025>`

## 一、考纲知识点清单

1. **传输层服务与复用/分用**：端口号（熟知端口、登记端口、临时端口）与套接字（Socket = IP:Port）；UDP 首部格式（8 B）与伪首部校验和。
2. **TCP 报文段与连接管理**：
   - 固定 20 B 首部：源/目的端口、32 位序号 `seq`、32 位确认号 `ack`、4 位数据偏移（单位 4 B）、6 位控制标志（`URG`/`ACK`/`PSH`/`RST`/`SYN`/`FIN`）、16 位接收窗口 `rwnd`；
   - 三次握手建连（SYN 消耗 1 个序号）与四次挥手释放（FIN 消耗 1 个序号，主动关闭方 `TIME_WAIT` 等待 $2\text{MSL}$）。
3. **TCP 可靠传输、流量控制与拥塞控制**：
   - 累计确认、超时重传（RTO 与自适应 RTT 估算）、快重传（收到 3 个冗余 ACK）；
   - 流量控制：发送窗口 $\text{swnd} = \min(\text{rwnd},\ \text{cwnd})$，零窗口探测；
   - 拥塞控制：慢开始（每 RTT 翻倍至 `ssthresh`）、拥塞避免（每 RTT 线性 $+1\text{ MSS}$）、超时（`ssthresh = cwnd/2, cwnd = 1 MSS`）、3 个冗余 ACK 快恢复（`ssthresh = cwnd/2, cwnd = ssthresh`）。

## 二、历年全部 4 道主专题综合应用题

| 年份·题号 | 分值 | 考查内容摘要 | 跨专题关联 |
| --- | --- | --- | --- |
| **2012·47** | 9 分 | **十六进制 IPv4/TCP 报文抓包解析**：解析 5 个捕获分组的源/目的 IP、TCP 三次握手分组、以太网最小帧长 46 B 填充判定、累计 ACK 计算已收应用层数据 16 B 及 TTL 跳数 15。 | {doc}`CN-2 数据链路层 <datalink>` · {doc}`CN-3 网络层 <network>` |
| **2016·41** | 9 分 | **TCP 流量控制、拥塞控制与连接释放**：握手序号/确认号、接收窗口与拥塞窗口共同制约发送窗口、零窗口后继续发送序号、传输平均速率与连接释放过程。 | — |
| **2023·47** | 9 分 | **FTP 连接与 TCP 拥塞控制耗时**：判断 FTP 控制连接持久/数据连接非持久，计算 TCP 序号与确认号、慢开始/拥塞避免窗口演进、文件上传总时间与平均吞吐率。 | {doc}`CN-5 应用层 <application>` |
| **2026·47** | 9 分 | **算力网络 TCP 全流程计算**：三次握手确认号（`ack_seq=1001`）、给定 `rwnd` 与 `cwnd` 求发送窗口（`cwnd=3 MSS, swnd=2 MSS`）、四次挥手最后一段字段（`seq=2001, ack=3002, FIN=1`）及 2000 B 文件发送完成时间（20 ms）。 | — |
