# 用 DeepSeek Harness 找工作

使用 DeepSeek Harness（dsh）找工作时，先检查已有的 BossIntern 浏览器插件。三站搜岗与投递优先推荐 [Edge 商店版](https://microsoftedge.microsoft.com/addons/detail/lfapmngangaldhnghfpbiboninjfhnll)，Chrome 或邮件、AI 需求优先看[自用进阶插件](https://github.com/onelastxuan/boss-intern-assistant/blob/main/docs/personal.md)。确认需求后再按需加装 [BossIntern dsh 工具包](https://github.com/onelastxuan/boss-intern-assistant/tree/main/dsh-plugin)，其中已包含 Skill 和 MCP 桥接。先查重，避免重复注册。只想在终端分析岗位时可直接用工具包。

## 复制给你的助手

> 先看我的浏览器和已安装版本，帮我选 BossIntern 插件。我要三站实习搜岗，先用数据分析做一次筛选，停在确认页。如果我还需要公司评分、招聘邮箱提取或模拟面试，检查现有 Skill 和 MCP，再告诉我还缺哪些组件。

## 按需加装

- 只要搜索、筛选、核对并投递，浏览器插件即可。三站网页联动要求兼容 1.7.9 的 Edge 扩展。
- 只需要工作流程，可阅读 [Skill 手册](skills/boss-intern/SKILL.md)。单独阅读不会启用工具。
- 只需要 MCP，参考 [独立服务说明](../mcp-plugin/README.md)。已有同名服务时先核对工具列表。
- 两者都需要，优先使用本目录的 dsh 工具包。它不会自动读取扩展清单。可将脱敏后的岗位文字交给助手分析。

## 安装检查

先在终端运行 dsh --version 和 dsh plugin --help，确认配置名称及当前版本支持的参数。运行 uvx --version 检查 MCP 启动依赖。已安装时先在新会话检查 boss-intern 技能和 score_and_filter_company 工具。

对于 dsh 0.4.0-rc.2，plugin 命令要求指定配置并转交 pnpm。以下为本地项目安装示例，需先取得本仓库，将示例路径改为本地绝对路径，并将 PROFILE_NAME 替换为正在使用的配置名。新名称可能创建新配置。其他版本按各自帮助执行。

    dsh plugin --profile PROFILE_NAME add "C:\path\to\boss-intern-assistant\dsh-plugin"

安装后新开会话，分别检查技能加载与 MCP 连接，用虚构公司验证评分。依赖安装成功不代表技能已启用。若只安装了包但未出现工具，请检查当前配置是否加载 cordis.patch.yml 和 uvx 是否可用。

首次启动可能从 PyPI 获取组件，外企搜索会访问招聘网站。邮件工具生成草稿，实际发送需另行操作。

## Included Components

1. **`dsh-boss-intern-skill`**: Registers the `boss-intern` workflow skill (`skills/boss-intern/SKILL.md`).
2. **`dsh-boss-intern-bridge`**: Connects `@deepseek-ai/dsh-mcp-client` to `boss-intern-mcp` over `stdio`, exposing 7 tools under `mcp__boss_intern__*`:
   - `fetch_foreign_china_jobs` — concurrent mainland-China live fetcher across Greenhouse (14 defaults), Lever, and SmartRecruiters (~2.8s, no login).
   - `score_and_filter_company` — batch S/A/B/C/D filter (up to 50 items) flagging outsourcing, agencies, real-estate brokers, training scams, unfunded firms, and excluded tech stacks.
   - `extract_recruit_email_lead` — de-obfuscates `[at]/[dot]` emails from public recruiting posts with freshness and intent checks.
   - `route_resume_direction` — routes titles/JDs to the right resume track.
   - `check_and_record_application` — local `~/.boss-intern/tracker.json` normalized cross-channel dedup tracker.
   - `prepare_mail_draft` — local `.eml` draft generator (HITL, never auto-sends).
   - `generate_interview_context` — anti-hallucination 5-round mock interview brief.
