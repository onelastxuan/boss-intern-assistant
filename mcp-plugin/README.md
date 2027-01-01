# BossIntern MCP Plugin v0.2.0（完整聚合版 · 跨端 AI 插件）

![BossIntern MCP 10 秒实机演示](https://raw.githubusercontent.com/onelastxuan/boss-intern-assistant/main/mcp-plugin/demo.gif)

让 **Antigravity、Claude Code、Codex、Cursor、Cherry Studio** 等任意支持 MCP / SKILL 的 AI 客户端，直接调用 **BossIntern 完整聚合版引擎**（非商店精简版）——**零第三方依赖、免配额外大模型 API Key、100% 本地隐私安全**。

## 为什么用 BossIntern MCP？（与常见求职 MCP 的差异）

| 维度 | 常见 BOSS 自动化 MCP（Playwright / `go-rod`） | 海外 ATS MCP（`open-roles` 等） | **BossIntern MCP（本项目）** |
| :--- | :--- | :--- | :--- |
| **部署与风控** | 需装无头浏览器 / Docker / 扫码交 Cookie，易触发封号 | 轻量，但无国内规则 | **零第三方依赖（纯 Python 3 stdlib）、不托管账号 Cookie、零封号风险** |
| **在华外企清洗** | 不支持 | 混杂 `APAC / Greater China / 港澳台` | **三通道并发直查 Greenhouse 14 家 + Lever + SmartRecruiters，严格洗出中国大陆实习/全职岗（~2.8s）** |
| **国内防坑与邮箱** | 只管海投，外包/房产经纪/未融资照投 | 无中文规则 | **内置完整版 S/A/B/C/D 批量排雷 + 小红书/公众号 `[at]/[dot]` 变形邮箱合规提取** |
| **执行闭环** | 单端自动化 | 只查不记 | **双端协同**：高频网页操作交给同仓 MV3 浏览器插件，AI 查岗/排雷/记账/模拟面交给 MCP |

## 内置 7 个完整版 MCP 工具
1. **`score_and_filter_company`**：完整版 `S/A/B/C/D` 规则（支持单家 & 一次批量 50 家），瞬间排雷外包、人力、房产经纪、培训、未融资与不匹配技术栈/学历。
2. **`fetch_foreign_china_jobs`**：**三通道多线程并发**免登录拉取在华外企官方直招（Greenhouse 14 家 + Lever + SmartRecruiters），支持实习 / 全职 / 全部模式切换，~2 秒出结果。
3. **`extract_recruit_email_lead`**：完整版小红书/公众号/官网招聘帖解析器，还原 `[at]/[dot]` 变形邮箱、校验时效、拦截已招满/付费内推并提取收简历语境证据。
4. **`route_resume_direction`**：按岗位名与 JD 自动路由简历方向（AI Agent / Data / PM / FDE / AI Eval / 量化 / 算法）。
5. **`check_and_record_application`**：本机 `~/.boss-intern/tracker.json` 跨渠道归一化防重账本（`check` / `add` / `update_status` / `list` / `stats`）。
6. **`prepare_mail_draft`**：生成本地 `.eml` 邮件草稿与预览（HITL 人工确认，绝不静默发信）。
7. **`generate_interview_context`**：防编造 5 轮递进式高压模拟面试上下文。

## 方式一：一行免 Clone 接入（推荐，需已安装 `uv`）

在 Cursor / Claude Desktop / Claude Code / Antigravity / Cherry Studio 的 MCP 配置中加入：

```json
{
  "mcpServers": {
    "boss-intern": {
      "command": "uvx",
      "args": [
        "--from",
        "git+https://github.com/onelastxuan/boss-intern-assistant.git#subdirectory=mcp-plugin",
        "boss-intern-mcp"
      ]
    }
  }
}
```

## 方式二：纯 Python 3 本地直跑（零依赖，无需 `uv`）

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

## 试试这样对你的 AI 说
- “帮我批量筛一下这 10 家公司里哪些是外包、房产中介或未融资”
- “三通道查一下今天在华外企放了哪些实习岗（关键词 AI 或 Data）”
- “解析一下这篇小红书招聘帖，提取有效投递邮箱并检查有没有坑”
- “记一下我刚在牛客投了拼多多大模型算法实习，看看我这周各渠道投了多少”
