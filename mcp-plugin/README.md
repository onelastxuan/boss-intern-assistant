# BossIntern MCP Plugin（跨端 AI 客户端插件）

让 **Antigravity、Claude Code、Codex、Cursor** 等任意支持 MCP / SKILL 的 AI 客户端，直接调用你的本地求职工作台能力——**零第三方依赖（仅需 Python 3）、免配额外大模型 API Key（直接复用宿主 AI）、100% 本地隐私安全**。

## 内置 4 个 MCP 工具
1. `score_and_filter_company`：按 `S/A/B/C/D` 规则瞬间排雷外包、中介、培训与未融资小作坊。
2. `fetch_foreign_china_jobs`：免登录实时拉取在华外企公开 Greenhouse 岗位（支持实习/全职切换）。
3. `check_and_record_application`：本机 `~/.boss-intern/tracker.json` 跨渠道防重账本与复盘统计。
4. `generate_interview_context`：将目标 JD 与简历打包为 5 轮递进式高压模拟面试上下文。

## 30 秒接入配置（MCP JSON）

在你的 AI 客户端 MCP 配置文件（如 Cursor / Claude Desktop / Antigravity MCP 配置）中加入：

```json
{
  "mcpServers": {
    "boss-intern": {
      "command": "python",
      "args": ["/path/to/mcp-plugin/server.py"]
    }
  }
}
```

将同目录下的 `SKILL.md` 复制到你的客户端 `skills/` 目录即可自动触发自然语言调度，例如：
- “帮我筛一下这 10 家公司里哪些是外包或未融资”
- “查一下 Databricks 和 Airbnb 今天在国内有没有放新的实习岗”
- “记一下我刚在牛客投了拼多多大模型算法实习，看看我这周各渠道投了多少”
- “根据这个字节 JD 和我的简历，直接开一场 5 轮高压模拟面”
