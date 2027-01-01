## 🤖 Model Context Protocol (MCP) Server

This repository ships a **zero-dependency, local-first Model Context Protocol (MCP) Server** (`stdio` JSON-RPC 2.0, pure Python 3 stdlib) in [`mcp-plugin/server.py`](../mcp-plugin/server.py), with packaging in [`mcp-plugin/pyproject.toml`](../mcp-plugin/pyproject.toml), agent skill guide in [`mcp-plugin/SKILL.md`](../mcp-plugin/SKILL.md), and full documentation in [`mcp-plugin/README.md`](../mcp-plugin/README.md).

Compatible with **Claude Desktop, Claude Code, Cursor, Antigravity, Codex, Cherry Studio**, and any standard MCP client.

![BossIntern MCP Server Demo](../mcp-plugin/demo.gif)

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
