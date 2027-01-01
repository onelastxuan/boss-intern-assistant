<div align="center">

# 速投 → 面试工作台（BossIntern）

**面向实习、校招与全职求职的开源本地工作台 & Model Context Protocol (MCP) Server**  
浏览器端支持 **BOSS 直聘、牛客、实习僧** 多渠道筛选与投递（基础筛选无需 AI）；同时内置 **零依赖本地 MCP Server（[`mcp-plugin/server.py`](mcp-plugin/server.py)）**，可直接接入 Cursor、Claude Code、Claude Desktop、Cherry Studio 等 AI 客户端。

[![GitHub Stars](https://img.shields.io/github/stars/onelastxuan/boss-intern-assistant?style=flat&logo=github&label=Stars)](https://github.com/onelastxuan/boss-intern-assistant/stargazers)
[![Latest Release](https://img.shields.io/github/v/release/onelastxuan/boss-intern-assistant?label=最新版本)](https://github.com/onelastxuan/boss-intern-assistant/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/onelastxuan/boss-intern-assistant/total?label=总下载量)](https://github.com/onelastxuan/boss-intern-assistant/releases)
[![MCP Server](https://img.shields.io/badge/MCP-Model%20Context%20Protocol-blue)](#mcp-server)
[![PyPI](https://img.shields.io/pypi/v/boss-intern-mcp?label=PyPI)](https://pypi.org/project/boss-intern-mcp/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

<!-- downloads:start -->
**[下载 Windows 桌面预览版 1.7.0](https://github.com/onelastxuan/boss-intern-assistant/releases/download/desktop-v1.7.0-preview/BossIntern-Desktop-1.7.0-win64.zip)**　·　**[下载 Chrome / Edge 插件 1.7.0](https://github.com/onelastxuan/boss-intern-assistant/releases/download/v1.7.0/BossIntern-v1.7.0.zip)**　·　**[接入 MCP Server（AI 客户端）](#mcp-server)**
<!-- downloads:end -->

[**安装与试用**](#quickstart) · [**MCP Server 接入（7 Tools）**](#mcp-server) · [**安全与隐私说明**](PRIVACY.md) · [**防封与合规指南**](#-安全防封与合规边界) · [**反馈问题 / 许愿新功能**](https://github.com/onelastxuan/boss-intern-assistant/issues)

> 觉得帮到了你，欢迎点一下右上角 ⭐ **Star**，让更多在找实习和工作的同学看到这个开源工具。

</div>

---

## 为什么做这个工具？

我自己也在找实习。每天在 BOSS 直聘、牛客和各种招聘页之间来回切，光是一眼避开外包/中介/错位岗位、换城市翻页、记录投过哪家，就要耗掉大量时间。

市面上的求职工具大多只盯社招 BOSS 单平台，或者要配复杂的后端运行环境。所以我做了这套 **本地优先、MIT 开源、无需编程** 的双形态工具：
- **桌面工作台 / 浏览器插件**：把「筛选排雷 → 多渠道投递 → 跨平台去重 → 约面后备面」整条链路收进一个界面里；
- **Model Context Protocol (MCP) Server**（[`mcp-plugin/server.py`](mcp-plugin/server.py)）：把核心的排雷规则、在华外企直招拉取、招聘邮箱提取与防重账本开放给任意 AI 客户端直接调用。

---

<a id="quickstart"></a>

## 安装与试用

> **普通用户请直接下载打包好的发行版，不需要克隆源码或执行编译命令。**

**Windows 桌面预览版**　完整解压，运行 BossIntern 文件夹中的 BossIntern.exe。首次从 Google 下载约 218 MB 的 Chrome for Testing，启动器未签名。点「打开三个平台」分别登录，后续沿用有效会话。遇到旧版启动拦截页请使用完整新版包。

**Chrome / Edge 插件**　适合已经在浏览器登录的用户。

1. 下载上方插件 ZIP 并解压。
2. 在 Chrome / Edge 地址栏打开 `chrome://extensions` 或 `edge://extensions`，开启右上角 **「开发人员模式」**。
3. 点击 **「加载已解压的扩展程序」**，选中解压出来的 **`extension`** 文件夹即可使用。
4. 需要 AI 协助时，在弹窗点「更多工具」，复制配置指令。

### 30 秒看懂三平台联动

![三平台登录、筛选与进度示例](docs/quickstart.gif)

演示使用示例数据，未提交申请。首次试用请先核对筛选条件和站内简历，建议从一个渠道开始。点击投递会实际发起 BOSS 沟通或提交站内简历。插件与桌面版的登录和记录独立，切换前请核对已投岗位。

工作台首页底部可自愿开启本地使用统计，默认关闭。统计打开天数与首次确认所在天，只有自行复制并分享后维护者才会收到。

---

## 🚀 核心能力一览（实习 · 校招 · 全职双模式）

| 模块 | 解决什么痛点 | 核心能力 |
| :--- | :--- | :--- |
| **BOSS 直聘** | 多城市反复切、效率低、容易重复聊 | 多城市队列、关键词与离线岗位评分、先预览再沟通、每日限额、当前页续投 |
| **牛客实习** | 每次只筛出几个岗、混进中介或错位方向 | **投递偏好（优先/屏蔽公司 + 目标/排除词）**、**精选/均衡/广投三档企业筛选**、自动翻页查新、弹窗确认与自动关页 |
| **公开邮箱直投** | 0 实习在招聘软件已读不回 | 独立本地邮箱整理套件：公开邮箱提取、按收件人防重、按方向挂 PDF 生成草稿、发前人工终审 |
| **外企在华岗位（实验性）** | 外企入口分散在 Greenhouse/Lever/Workday | 单独隔离实验入口，集中查新在华开放岗，不拖慢国内主渠道 |
| **跨渠道账本 & AI 辅助** | 海投记混、简历不知匹配哪家 | 跨渠道自动查重、CSV 导出；支持拖入配置文件一键测通全局 AI API（基础筛选无需 AI，接口异常自动回退本地规则） |
| **MCP Server（AI 客户端接入）** | 想在 Cursor / Claude 中一句话查岗排雷 | 内置零依赖标准 `stdio` JSON-RPC 2.0 MCP Server（[`mcp-plugin/server.py`](mcp-plugin/server.py)），暴露 7 个工具，支持 `uvx` 一行接入 |
| **一键准备面试** | 约面紧张忘词、八股不贴合 JD | 从投递记录一键导出目标岗位 `context.txt`，联动独立开源的 [AI 面试练习提词器](https://github.com/onelastxuan/ai-teleprompter) 模拟追问 |

---

<a id="mcp-server"></a>

## 🤖 Model Context Protocol (MCP) Server

This repository ships a **zero-dependency, 100% local-first Model Context Protocol (MCP) Server** (`stdio` JSON-RPC 2.0, pure Python 3 stdlib) in [`mcp-plugin/server.py`](mcp-plugin/server.py), with packaging in [`mcp-plugin/pyproject.toml`](mcp-plugin/pyproject.toml), agent skill guide in [`mcp-plugin/SKILL.md`](mcp-plugin/SKILL.md), and full documentation in [`mcp-plugin/README.md`](mcp-plugin/README.md).

Compatible with **Claude Desktop, Claude Code, Cursor, Antigravity, Codex, Cherry Studio**, and any standard MCP client.

![BossIntern MCP Server Demo](mcp-plugin/demo.gif)

### Exposed MCP Tools (7 Tools)

| MCP Tool Name | Description |
| :--- | :--- |
| `score_and_filter_company` | Batch/single S/A/B/C/D company & role classifier (up to 50 items per call). Flags outsourcing, staffing agencies, real-estate brokers, training scams, unfunded firms, excluded tech stacks, and degree mismatches. |
| `fetch_foreign_china_jobs` | Concurrent 3-channel live fetcher for mainland-China roles at foreign tech/quant firms via **Greenhouse (14+ boards), Lever, and SmartRecruiters** public APIs (no login required, ~2.8s). |
| `extract_recruit_email_lead` | Parses public recruiting posts to de-obfuscate `[at]/[dot]` emails, check post freshness, block stopped/paid-referral posts, and extract hiring-intent evidence. |
| `route_resume_direction` | Routes a target job title/JD to the best-matching resume track (`dev` / `data` / `product` / `fde` / `eval` / `algorithm` / `quant`). |
| `check_and_record_application` | Local-only cross-channel normalized deduplication tracker (`~/.boss-intern/tracker.json`) supporting `check`, `add`, `update_status`, `list`, and `stats`. |
| `prepare_mail_draft` | Generates a safe local `.eml` email draft for human-in-the-loop (HITL) review; never sends email automatically. |
| `generate_interview_context` | Packages target company, role, JD, and candidate summary into an anti-hallucination 5-round high-pressure mock interview brief. |

### Quick MCP Setup (`mcpServers` JSON)

**Option 1: One-line install via `uvx` from PyPI (recommended, no clone required)**

```json
{
  "mcpServers": {
    "boss-intern": {
      "command": "uvx",
      "args": ["boss-intern-mcp"]
    }
  }
}
```

**Option 2: Run directly with Python 3 (zero external dependencies)**

```json
{
  "mcpServers": {
    "boss-intern": {
      "command": "python",
      "args": ["/path/to/boss-intern-assistant/mcp-plugin/server.py"]
    }
  }
}
```

<details>
<summary>国内主流客户端接入指南（腾讯 WorkBuddy / Cherry Studio / 字节 Trae）</summary>

- **腾讯 WorkBuddy / CodeBuddy**：左侧「连接器 → 自定义 MCP」（或编辑 `~/.workbuddy/mcp.json`）粘贴上方 `uvx boss-intern-mcp` 配置，保存后在列表中点击 **「信任（Trust）」** 生效。
- **Cherry Studio**：进入「设置 → MCP 服务器 → 从 JSON 导入」粘贴上方配置并启用，对话页开启 MCP 开关即可调用（待魔搭 MCP 广场过审后也支持「魔搭同步」一键拉取）。
- **字节 Trae**：进入「设置 → MCP → 手动配置」（或编辑 `.trae/mcp.json`）粘贴上方配置，在内置 Agent 工具列表中勾选 `boss-intern` 即可使用。
- *PyPI 官方页面：[https://pypi.org/project/boss-intern-mcp/](https://pypi.org/project/boss-intern-mcp/)（国内网络可直接使用 PyPI 镜像源秒装，或选用上方本地 Python 3 零依赖方案）。*

</details>

---

## 📷 功能示意图

![BOSS 直聘智能沟通：筛选岗位、确认队列、自动沟通](docs/feature-images/01-boss.png)

<details>
<summary>展开查看其余 4 张功能图（多渠道、AI 简历、招聘邮箱、面试练手）</summary>

![外企与多渠道求职](docs/feature-images/02-channels.png)
![AI 简历与岗位匹配](docs/feature-images/03-ai-resume.png)
![招聘邮箱批量投递](docs/feature-images/04-email.png)
![AI 面试练习提词器](docs/feature-images/05-interview.png)

</details>

---

## 🛡 安全、防封与合规边界

- **100% 本地运行**：基于浏览器官方 Manifest V3 扩展机制在你自己的登录会话中运行，**无商业后端、零账号密码托管、不向作者上传简历或聊天记录**（详见 [PRIVACY.md](PRIVACY.md)）。
- **人工主导确认（HITL）**：所有筛选规则、配额和批次均由本人配置并显式启动；遇到平台验证码、登录校验或复杂表单时**自动暂停并交由人工处理，绝不绕过任何平台风控**。
- **合理使用建议**：请控制每日沟通上限并保留 5–8 秒随机间隔，先点「仅预览」核对命中结果再开始沟通，严格遵守各招聘平台用户协议。
- **免责声明**：本软件按 MIT 协议开源免费提供，不收取会员费；如自行接入第三方大模型或邮件服务，相关服务商可能产生费用。工具不保证账号状态、岗位质量、投递送达或面试录用结果。

---

## 💬 交流与反馈

- **功能许愿 & Bug 反馈**：直接提交 [GitHub Issues](https://github.com/onelastxuan/boss-intern-assistant/issues)（提交前请务必打码个人简历、手机号、邮箱与 API Key）
- **反馈 QQ 群**：`738292297`（也可在插件顶部点「反馈 QQ 群」查看）

<details>
<summary>开发者从源码构建（普通用户无需操作）</summary>

需要 Node.js 22+：
```bash
git clone https://github.com/onelastxuan/boss-intern-assistant.git
cd boss-intern-assistant
node build.cjs
# 加载生成的 dist/Unified 目录
```

</details>
