# 国内主流 AI 客户端（WorkBuddy / Cherry Studio / Trae）MCP 实操推广帖草稿

> **发布状态（已验证上线）**：
> - `boss-intern-mcp 0.2.0` 已正式发布至 PyPI（[https://pypi.org/project/boss-intern-mcp/](https://pypi.org/project/boss-intern-mcp/)），以下三平台文案均已升级为极简 **`uvx boss-intern-mcp`** 一行配置，可直接发布。

---

## 一、掘金实战帖草稿（主攻字节 Trae + 国内开发者，天然契合平台调性）

**标题**：
`在 Trae / WorkBuddy / Cherry Studio 里接入零依赖本地求职 MCP：2.8 秒并发查在华外企直招 + 批量排雷外包`

**标签**：`MCP`、`Trae`、`AI Agent`、`Python`、`春招`

**正文**：
```markdown
春招和找实习期间，最耗时间的往往不是写简历，而是每天重复做三件事：
1. 挨个打开 Greenhouse / Lever / SmartRecruiters 翻在华外企岗位，还得手动筛掉混在里面的香港/台湾/新加坡岗；
2. 国内招聘列表里混着大量外包、人力驻场、房产经纪和未融资小作坊，肉眼甄别非常费神；
3. 跨 BOSS、牛客、外企官网、邮箱投递后，经常记混哪家投过、发的是哪一版简历。

我把之前开源的本地求职工具抽了一套 **零第三方依赖（纯 Python 3 标准库）的本地 MCP Server（`boss-intern-mcp`）**，不装 Playwright、不托管账号 Cookie、也不用额外配大模型 API Key，直接挂进 **字节 Trae、腾讯 WorkBuddy、Cherry Studio、Cursor** 就能用。

### 实测效果（10 秒演示）
（发帖时上传 `mcp-plugin/demo.gif`）

实测一次调用内置的 7 个工具：
- `fetch_foreign_china_jobs`：免登录多线程并发拉取 14 家 Greenhouse + Lever + SmartRecruiters 在华大陆岗位（自动剔除港澳台海外，支持 `intern` / `full` / `all` 模式）。实测跑完 18 个公开源耗时 **2.78 秒、0 报错**，实时拉出 WorldQuant、Payoneer、Landor 等在华实习岗。
- `score_and_filter_company`：一次批量评估最多 50 家公司，按 `S/A/B/C/D` 分级拦截外包/人力/房产经纪/培训/未融资，支持排除技术栈（如 Java/C++）与本科硬过滤，实测耗时 **1.3 ms**。
- `extract_recruit_email_lead`：给小红书/公众号招聘帖文本，自动还原 `[at]/[dot]` 变形邮箱、校验帖子时效、拦截已招满/付费内推，并输出明确收简历证据。
- `route_resume_direction`：按岗位标题和 JD 自动路由最匹配的简历方向（Agent 开发 / Data / PM / FDE / Eval / 算法 / 量化）。
- `check_and_record_application`：纯本地 `~/.boss-intern/tracker.json` 跨渠道归一化防重账本（自动去重「有限公司」「实习生」和中英文城市）。
- `prepare_mail_draft`：生成本地 `.eml` 邮件草稿供人工确认，绝不静默发信。
- `generate_interview_context`：基于真实 JD 与简历生成防编造 5 轮递进式模拟面试提纲。

### 国内 3 大客户端 30 秒一行接入

已上架 PyPI（`boss-intern-mcp`），国内直接走 PyPI 镜像源秒装，无需 clone 仓库：

**通用 `mcpServers` 配置（推荐，需已安装 `uv`）**：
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
*(若无 `uv`，也可 clone 后用 `"command": "python", "args": ["/你的路径/mcp-plugin/server.py"]` 零依赖直跑。)*

- **字节 Trae**：打开「设置 → MCP → 手动配置（`.trae/mcp.json`）」粘贴保存，在内置 Agent 工具列表勾选 `boss-intern` 即可。
- **腾讯 WorkBuddy / CodeBuddy**：左侧「连接器 → 自定义 MCP」（或编辑 `~/.workbuddy/mcp.json`）粘贴保存后，在列表中点一下 **「信任（Trust）」** 生效。
- **Cherry Studio**：进入「设置 → MCP 服务器 → 从 JSON 导入」粘贴保存，在对话底部开启 MCP 开关即可让 Qwen / DeepSeek 等模型调用。

### 隐私与开源说明
- MIT 开源、100% 本地运行，不传简历、不读浏览器 Cookie、不碰发信密码。
- 开源仓库：`https://github.com/onelastxuan/boss-intern-assistant/tree/main/mcp-plugin`

如果你有常投的在华外企 Greenhouse / Lever slug，欢迎在评论区或 GitHub Issue 补充，我一起合进默认直招池。
```

---

## 二、小红书图文/短录屏草稿（零营销词 · 主打 WorkBuddy / Cherry Studio 效率视觉反差）

> **合规提醒**：正文严禁出现 `GitHub`、`进群`、`主页置顶`、`外包`（用“驻场/中介/小作坊”替代）等易限流词，主打真实工具体验分享。

**封面图**：直接用 `mcp-plugin/demo.gif` 截关键帧（暗黑极客对话框 + 2.78s 出外企岗位表 + 绿红标签对比）

**标题**（3 选 1）：
1. `用 WorkBuddy 接了个本地求职工具，3秒查完18家外企实习`
2. `春招信息差：让 Cherry Studio 帮我查在华外企直招+避坑`
3. `打工人/大学生实测：AI客户端一句话筛完10家公司真假`

**正文**：
```text
以前每天找实习，光翻各个外企官网、辨别小作坊和驻场公司、记自己哪家投过，就要耗掉一两个小时。

最近把这套筛选和查岗逻辑做成了一个纯本地 MCP 小工具，直接接进腾讯 WorkBuddy、Cherry Studio 或者 Trae 里，现在每天早上只要给 AI 打一句话：

“帮我查一下今天在华外企放了哪些实习，再把我刚看的这几家公司筛一遍。”

实测 3 秒不到直接吐出两张表：
1️⃣ 18 家在华外企实时直招（自动过滤掉港澳台和海外，只留大陆岗位，附官方申请链接）
2️⃣ 批量公司风险分级（头部厂标绿、驻场/房产中介/未融资直接标红避坑）
3️⃣ 顺手还能从招聘帖里提取变形邮箱、记跨渠道防重账本

最安心的是纯 Python 本地跑，不登招聘账号、不上传简历、也不用额外花钱买 API Key。

用 WorkBuddy / Cherry Studio / Trae 的同学想试用的话，评论区扣个「1」或者说说你最想加哪家外企，我整理个保姆级配置步骤发出来👇

#AI工具 #求职效率 #大学生找实习 #春招 #WorkBuddy #CherryStudio #信息差
```

---

## 三、Linux.do 极客分享帖草稿（硬核、讲架构取舍与实测数据）

**标题**：
`[开源] 零依赖纯 Python stdlib 本地求职 MCP：2.78s 三通道并发拉在华外企 ATS + 批量排雷 + 变形邮箱解析`

**正文**：
```markdown
逛了一圈现有的求职类 MCP，发现基本分成两类极端：
- 国内的 `mcp-bosszp` 等大多套一层 Playwright / `go-rod` 无头浏览器，部署重、要交 Cookie，还容易触发风控；
- 国外的 `open-roles-mcp` 只抓欧美 ATS，不会把中国大陆从 `APAC / Greater China / HK / TW` 里剥离，也不懂中文求职的排雷和邮箱规则。

于是自己撸了一个走中间路线的 **零第三方依赖（纯 Python 3 stdlib）本地 stdio MCP Server**，只做公开合法数据源 + 本地规则引擎，**不碰无头浏览器、不托管任何账号凭据**：

### 7 个工具 & 实测数据
1. `fetch_foreign_china_jobs`：`ThreadPoolExecutor` 并发拉取 Greenhouse（14 默认板）+ Lever + SmartRecruiters 公开 API，严格按 300+ 大陆城市正则清洗、剔除港澳台海外。实测 18 个源 **2.78s、0 errors**。
2. `score_and_filter_company`：支持单条或最多 50 条批量评估，S/A/B/C/D 分级（内置大厂/AI 独角兽/量化/外企白名单 + 外包/人力/房产经纪/培训/未融资规则 + 技术栈/本科硬过滤），实测 **1.3ms**。
3. `extract_recruit_email_lead`：还原 `[at]/[dot]` 变形邮箱、解析帖子时效、拦截已招满/付费内推、提取收简历上下文证据。
4. `route_resume_direction`：多方向简历路由。
5. `check_and_record_application`：本地 `~/.boss-intern/tracker.json` 归一化跨渠道防重。
6. `prepare_mail_draft`：纯本地 `.eml` 草稿生成（HITL，绝不静默发信）。
7. `generate_interview_context`：防编造 5 轮模拟面上下文。

### 接入方式（WorkBuddy / Cherry Studio / Trae / Cursor / Claude Code 通用）
已上架 PyPI（[https://pypi.org/project/boss-intern-mcp/](https://pypi.org/project/boss-intern-mcp/)），一行免 clone 直接启动：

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
*(也可 clone 后用 `python mcp-plugin/server.py` 零依赖直跑。)*

仓库地址：`https://github.com/onelastxuan/boss-intern-assistant/tree/main/mcp-plugin`（MIT 协议，单文件核心逻辑，放心审计源码）。欢迎大佬拍砖或提 PR 补充更多在华外企 ATS slug。
```
