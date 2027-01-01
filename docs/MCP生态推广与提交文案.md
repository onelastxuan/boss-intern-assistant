# BossIntern MCP v0.2.0 生态推广与提交清单

> 适用对象：Cursor / Claude Code / Antigravity / Cherry Studio / Codex 等 MCP 客户端用户。
> 核心卖点（不吹 Prompt 模板，只打硬核差异化）：
> 1. **免登录三通道并发查在华外企直招**（Greenhouse 14 家 + Lever + SmartRecruiters，2.78 秒出 WorldQuant / Payoneer / Landor / Databricks / MongoDB 等真实岗位）
> 2. **国内求职防坑规则引擎**（单次批量 50 家，秒筛外包/人力/房产经纪/培训/未融资 + 技术栈/学历硬过滤）
> 3. **小红书/公众号招聘帖变形邮箱合规提取 + 本地跨渠道防重账本 + HITL 本地 `.eml` 草稿**
> 4. **零第三方依赖（纯 Python 3 stdlib）、100% 本地运行、免额外 LLM API Key**

---

## 一、4 个免费 MCP 导航站 & 广场直达提交（按国内转化率排序）

### 1. 魔搭 ModelScope MCP 广场（国内中文流量最高）
- **提交入口**：https://www.modelscope.cn/mcp （右上角「发布 / 托管 MCP Server」）
- **名称**：`BossIntern MCP（在华外企直招 + 求职防坑本地工作台）`
- **仓库地址**：`https://github.com/onelastxuan/boss-intern-assistant`
- **子目录**：`mcp-plugin`
- **一句话简介（中文）**：
  > 零依赖本地求职 MCP：免登录 2.8 秒并发拉取在华外企（Greenhouse/Lever/SmartRecruiters）真实岗位，批量排雷外包/中介/未融资企业，合规提取小红书招聘变形邮箱，并维护本地跨渠道防重账本。
- **推荐标签**：`求职` `实习` `招聘` `外企` `效率工具` `本地隐私`

### 2. MCP.so / Smithery.ai / Glama.ai（全球三大索引站）
- **MCP.so**：https://mcp.so/submit
- **Smithery.ai**：https://smithery.ai/new
- **Glama.ai**：https://glama.ai/mcp/servers （点击 Add Server）
- **英文名称**：`BossIntern MCP`
- **英文简介（直接复制）**：
  > Zero-dependency, 100% local-first MCP server for job seekers in China. Concurrently fetches live mainland-China roles from Greenhouse (14+ verified foreign tech/quant boards), Lever, and SmartRecruiters in ~2.8s without login; batch-filters outsourcing/agencies/unfunded companies; parses obfuscated `[at]/[dot]` recruiting emails with evidence; routes multi-track resumes; and tracks cross-channel applications locally.
- **安装配置 JSON（通用）**：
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

### 3. GitHub `awesome-mcp-servers` PR（长期自然 Star 来源）
- **目标仓库**：
  - `https://github.com/punkpeye/awesome-mcp-servers`
  - `https://github.com/wong2/awesome-mcp-servers`
- **PR 插入行（放在 Productivity / Search 分类下）**：
  ```markdown
  - [onelastxuan/boss-intern-assistant (mcp-plugin)](https://github.com/onelastxuan/boss-intern-assistant/tree/main/mcp-plugin) - Zero-dependency Python local MCP server for job search in China: concurrent Greenhouse/Lever/SmartRecruiters live fetcher, outsourcing/agency batch filter, recruit-email parser, and cross-channel dedup tracker.
  ```

---

## 二、V2EX `/go/share`（分享创造）原味实测贴

> **发帖建议**：周二至周四上午 10:00–11:30 或晚上 21:00–22:30，切忌营销感，直接讲自己找实习遇到的痛点 + 实测数据 + 开源代码。

**标题**：
`写了个零依赖本地求职 MCP：让 Claude Code / Cursor 2.8 秒并发查在华外企直招 + 批量排雷外包`

**正文**：
```text
最近春招/找实习，刷了一圈发现几个特别耗时间的重复劳动：
1. 查在华外企（WorldQuant / Databricks / MongoDB / Payoneer / Airbnb 等）得挨个翻 Greenhouse / Lever / SmartRecruiters，很多还混着香港/新加坡岗；
2. 国内招聘页里混着大量外包、人力驻场、房产经纪和未融资小作坊，肉眼挨个点开看很费神；
3. 跨 BOSS / 牛客 / 外企官网 / 邮箱投递后，经常忘了哪家投过、用的是哪版简历。

之前把这套逻辑做成了浏览器插件，这两天顺手把最完整的规则与抓取引擎抽成了一个纯 Python 3 标准库（0 第三方依赖）的本地 MCP Server，Cursor / Claude Code / Cherry Studio / Antigravity 都能直接挂上用：

内置 7 个工具：
- `fetch_foreign_china_jobs`：免登录多线程并发拉取 14 家 Greenhouse + Lever + SmartRecruiters 在华大陆岗位（自动剔除港澳台海外，支持实习/全职切换）。刚实测跑完 18 个源耗时 2.78 秒、0 报错，直接拉出 WorldQuant / Payoneer / Landor 等在华实习岗。
- `score_and_filter_company`：支持一次批量评估 50 家公司，按 S/A/B/C/D 分级，拦截外包/人力/房产经纪/培训/未融资，支持技术栈排除词和本科硬过滤。
- `extract_recruit_email_lead`：给小红书/公众号招聘帖文本，自动还原 `[at]/[dot]` 变形邮箱、校验时效、拦截已招满/付费内推，并提取收简历语境证据。
- `route_resume_direction`：按岗位和 JD 路由该投哪份简历版本（Agent 开发 / Data / PM / FDE / Eval / 量化等）。
- `check_and_record_application`：纯本地 `~/.boss-intern/tracker.json` 跨渠道防重账本（自动归一化「有限公司」「实习生」和中英文城市）。
- `prepare_mail_draft`：生成本地 `.eml` 草稿供人工核对，严守 HITL 绝不静默发信。
- `generate_interview_context`：按真实 JD 与经历打包防编造的 5 轮模拟面试追问上下文。

隐私与安全：
- 100% 本地运行，不传简历、不托管任何邮箱/网站凭据，也不需要额外配大模型 API Key（直接复用你当前的 AI 客户端）。

一行免 clone 接入（需 uv）：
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

也可以直接 clone 后用 `python mcp-plugin/server.py` 零依赖直跑。

开源地址：https://github.com/onelastxuan/boss-intern-assistant/tree/main/mcp-plugin

欢迎各位在找实习/跳槽的朋友试跑提 Issue，如果有常投的在华外企 Greenhouse/Lever slug 也欢迎评论补充，我合进默认池里。
```

---

## 三、小红书 / B 站 15 秒“降维打击”录屏脚本

- **画面 0–3 秒**：打开 Cursor / Cherry Studio / Claude，输入框只打一句话：
  > “帮我查一下今天在华外企放了哪些实习岗，顺便把我刚看的那 5 家公司排个雷”
- **画面 3–8 秒**：屏幕右侧跳出 `fetch_foreign_china_jobs`（2.8 秒）和 `score_and_filter_company` 调用记录，瞬间刷出 **WorldQuant / Payoneer / Landor 直投链接表格 + 软通/房产经纪直接标红 D 级排除**。
- **画面 8–15 秒**：切到 `tracker.json` 跨渠道防重拦截提示，底部一行大字收尾：
  > **零依赖 · 本地隐私 · 1 行代码接入你的 AI 客户端**
