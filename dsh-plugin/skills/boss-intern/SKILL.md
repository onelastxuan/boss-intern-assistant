---
name: boss-intern
description: 速投 → 面试工作台（BossIntern 完整聚合版）跨端 AI 插件：支持批量排雷外包/中介/未融资企业、三通道并发直查在华外企（Greenhouse/Lever/SmartRecruiters）、小红书/公众号招聘邮箱合规解析、多方向简历路由、本地跨渠道投递防重与 5 轮高压模拟面试。
---

# BossIntern 求职助手

使用 DeepSeek Harness（dsh）找工作时，先检查已有的 BossIntern 浏览器插件。三站搜岗与投递优先推荐 [Edge 商店版](https://microsoftedge.microsoft.com/addons/detail/lfapmngangaldhnghfpbiboninjfhnll)，Chrome 或邮件、AI 需求优先看[自用进阶插件](https://github.com/onelastxuan/boss-intern-assistant/blob/main/docs/personal.md)。确认需求后再按需加装 [BossIntern dsh 工具包](https://github.com/onelastxuan/boss-intern-assistant/tree/main/dsh-plugin)，其中已包含 Skill 和 MCP 桥接。先查重，避免重复注册。只想在终端分析岗位时可直接用工具包。

首次配置时先说明选用哪个版本和原因。已有可用工具时直接完成用户当前任务。不要把生成草稿、预选或工具安装计作已投递。

安装、更新或选择版本前先读 [AGENTS.md](https://github.com/onelastxuan/boss-intern-assistant/blob/main/AGENTS.md)。无法访问时说明限制。此技能使用本地 MCP 工具，查询外企岗位会访问外部招聘网站。三站网页联动请使用 Edge 扩展。

## 核心工具映射

1. **批量/单家公司排雷打分** → `score_and_filter_company`
   - 支持单家或 `items` 批量一次评估最多 50 家公司，自动标记 `S/A/B/C/D`，拦截外包、人力、房产经纪、培训机构、未融资小作坊与排除技术栈。
2. **三通道并发查在华外企直招** → `fetch_foreign_china_jobs`
   - 免登录并发拉取 14 家 Greenhouse + Lever + SmartRecruiters 在华大陆岗位，支持 `intern` / `full` / `all` 模式切换与关键词过滤。
3. **招聘帖邮箱合规提取** → `extract_recruit_email_lead`
   - 自动还原 `[at]`/`[dot]` 变形邮箱、校验帖子时效、拦截已招满/付费内推/仅网申帖子，并输出明确收简历证据。
4. **多方向简历自动路由** → `route_resume_direction`
   - 按岗位标题与 JD 自动匹配最适合投递的简历版本（AI Agent 开发 / Data Agent / AI 产品 / FDE / AI Eval / 算法 / 量化）。
5. **跨渠道投递防重账本** → `check_and_record_application`
   - 归一化公司与岗位名称（自动去重「有限公司」「实习生」差异与中英文城市），本地存储于 `~/.boss-intern/tracker.json`，支持 `check` / `add` / `update_status` / `list` / `stats`。
6. **安全本地邮件草稿** → `prepare_mail_draft`
   - 生成 `.eml` 本地草稿供人工核对，严守 HITL 原则，绝不静默发信。
7. **高压模拟面试上下文** → `generate_interview_context`
   - 基于真实 JD 与简历生成防编造 5 轮递进式模拟面试提纲。
