# BossIntern · 实习与全职求职助手

**[豆包、DeepSeek Harness、WorkBuddy 等国内助手使用指南与可复制指令](docs/china-agents.md)**

**[按使用场景选版本](docs/scenarios.md)**　[更新已有版本](docs/scenarios.md#已经装过想更新)　[AI 助手请先读 AGENTS.md](AGENTS.md)

**用 DeepSeek Harness 找工作？** 先选下方浏览器插件。要让 AI 批量筛公司、整理邮箱或准备面试，再加装 [BossIntern 专用 Skill + MCP](dsh-plugin/README.md)。

在 BOSS 直聘、牛客和实习僧找岗位，按城市、职位关键词和企业条件筛选，核对清单后再决定投给谁。

**[免费试用网页](https://onelastxuan.github.io/boss-intern-assistant/)**　[在 Edge 商店安装](https://microsoftedge.microsoft.com/addons/detail/lfapmngangaldhnghfpbiboninjfhnll)

## 选一个版本

| 你想怎么用 | 安装入口 | 使用说明 |
| --- | --- | --- |
| **Edge 商店版** · 日常求职，直接用浏览器登录 | [从微软安装](https://microsoftedge.microsoft.com/addons/detail/lfapmngangaldhnghfpbiboninjfhnll) | [三平台搜岗与确认投递](edge/README.md) |
| **BossIntern · 多平台5秒海投助手（自用版）** · Chrome / Edge，邮件、可选 AI 和多渠道工具 | [插件 ZIP · 1.8.12](https://github.com/onelastxuan/boss-intern-assistant/releases/download/v1.8.12/BossIntern-v1.8.12.zip) | [解压安装与功能图解](docs/personal.md) |
| **Windows 客户端** · 独立窗口和登录环境 | [Windows x64 · 1.7.0 预览版](https://github.com/onelastxuan/boss-intern-assistant/releases/download/desktop-v1.7.0-preview/BossIntern-Desktop-1.7.0-win64.zip) | [首次启动、登录与故障排查](docs/desktop.md) |

<!-- edge-source --> Edge 源码版本 **1.7.11**，商店可用版本请查 Edge 扩展管理页。

三个版本独立更新。请按渠道查看发行记录。不同版本的投递记录可能不互通，同一批岗位请只用一个版本。

## 1.8.13 源码更新

点击「一键复制 AI 配置指令」时读取[在线配置说明](https://onelastxuan.github.io/boss-intern-assistant/setup-v1.txt)，不可用时回退到本地说明。仅复制文字，不启动投递。维护者可在 gh-pages 分支编辑 setup-v1.txt，保留首行格式标记。

[自用扩展 v1.7.0](https://github.com/onelastxuan/boss-intern-assistant/releases/tag/v1.7.0) 仅作历史归档，保留下载与回溯，不再作为日常安装入口。Windows 客户端有独立的版本号。

## 1.8.12

牛客使用实习广场的公司名或职位名搜索框，分类保持全部职位。可在工作台改词并查看扫描结果。重置本轮统计保留今日累计和去重记录。

## 1.8.10

默认勾选 BOSS、牛客和实习僧。点击平台标签可取消或重新选中，选择会保存在本机。点击「一键投递」只启动已选平台，全部取消后无法启动。

## 1.8.9 更新日志（Chrome / Edge 浏览器扩展）

- **BOSS 直聘立即沟通自动发图片简历（防风控版）**：支持上传本地单页高清图片简历（仅存本机），关闭 BOSS 默认打招呼语后自动跨标签页接力发送；内置 **5 套带 `{岗位}` 动态变量的自然变体招呼语 + 模拟分段敲字输入**，避免 0ms 整段粘贴触发同质化风控。
- **三站共享站内搜索词 + 30 个细分岗位快捷模板**：BOSS 直聘、牛客、实习僧三站共享主搜索词（标红必填 + 醒目红色错误弹窗）；内置 16 个高频细分岗（AI Agent、FDE 前线部署、AI Eval 大模型评测、Data Agent、AI 产品经理、财务 BP、商业分析 BA、战略投资、跨境电商、供应链、投行行研、用研 UXR、AI 训练师、芯片硬件、量化等）+ 14 个学科大类，最近选过的模板与搜索词自动置顶。
- **牛客 & 实习僧稳定性大修**：牛客接入页面内搜索框共享主搜索词、修复大厂/研究所 B 级误杀、放宽投递弹窗匹配并支持 25 页连翻；实习僧修复切词中断、字体混淆校验与后台标签页不激活卡加载问题，主词扫 20 页、补词限 4 页防止宽泛词霸屏。
- **10 秒单岗看门狗 + 5–9 秒随机节流 + 零权限三站登录态静默检测**：单岗卡顿超 10 秒自动跳过换下一岗（遇到登录/验证/限流/额度满严格暂停保护账号）；不开标签页也能一键静默检测 BOSS / 牛客 / 实习僧真实登录态。

<a id="quickstart"></a>

## 第一次使用

1. [打开网页](https://onelastxuan.github.io/boss-intern-assistant/)，选择实习或全职。试试 [数据分析](https://onelastxuan.github.io/boss-intern-assistant/#intern-3)、[AI 产品](https://onelastxuan.github.io/boss-intern-assistant/#intern-1) 或 [金融与量化](https://onelastxuan.github.io/boss-intern-assistant/#intern-5)。网页可免费试筛，不需要安装、注册 BossIntern 或配置 API。
2. 要搜索真实岗位，在同一 Edge 配置文件安装商店版并登录所选招聘网站。刷新网页查看连接版本。
3. **1.7.9 及以上** 可点「打开平台并搜岗筛选」并行打开列表。**1.7.8** 需先自行打开列表，再同步筛选。更早版本请从插件图标打开工作台。仓库源码版本不代表商店已上线。
4. 核对所选岗位、站内简历和接收方后按提示授权。BOSS 使用站内招呼，牛客和实习僧使用站内简历。回执不明时先到原站核实。

<a id="advanced"></a>

## 进阶与开发

[自用插件指南](docs/personal.md) · [客户端指南](docs/desktop.md) · [Edge 源码](edge/extension) · [网页源码](https://github.com/onelastxuan/boss-intern-assistant/tree/gh-pages) · [版本定位与构建](AGENTS.md)

<a id="mcp-server"></a>

[AI 客户端接入 MCP](docs/mcp.md) 是单独的开发者工具。普通用户无需安装。

[多平台版隐私政策（Edge 与 GitHub）](PRIVACY.md) · [独立精简版隐私说明](edge/PRIVACY.md) · [反馈问题](https://github.com/onelastxuan/boss-intern-assistant/issues) · 反馈 QQ 群 738292297

反馈请注明版本、浏览器和复现步骤，截图前遮住简历、账号与联系方式。
