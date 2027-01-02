# BossIntern · 多平台5秒海投助手（自用版）

默认勾选 BOSS、牛客和实习僧。点击平台标签可取消或重新选中，选择会保存在本机。点击「一键投递」只启动已选平台，全部取消后无法启动。

「三站搜实习」会并行打开 BOSS 直聘、牛客和实习僧列表。5 秒仅指本地测试中的开页启动时间，不含加载、筛选、沟通或投递。弹窗和工作台都有网页版及 GitHub 最新版入口。

[返回版本选择](../README.md) · [下载插件 1.8.12](https://github.com/onelastxuan/boss-intern-assistant/releases/download/v1.8.12/BossIntern-v1.8.12.zip) · [发布记录](https://github.com/onelastxuan/boss-intern-assistant/releases/tag/v1.8.12)

这里的自用版指公开的进阶插件。使用自己的招聘网站账号和配置。以下图解涵盖配套工具，具体以下载包为准。网页联动请看 [Edge 商店版](../edge/README.md)。

**Chrome / Edge 插件**　适合已经在浏览器登录的用户。

1. 下载上方插件 ZIP 并解压。
2. 在 Chrome / Edge 地址栏打开 `chrome://extensions` 或 `edge://extensions`，开启右上角 **「开发人员模式」**。
3. 点击 **「加载已解压的扩展程序」**，选中解压出来的 **`extension`** 文件夹即可使用。
4. 需要 AI 协助时，在弹窗点「更多工具」，复制配置指令。

### 30 秒看懂三平台联动

![三平台登录、筛选与进度示例](quickstart.gif)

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
| **MCP Server（AI 客户端接入）** | 想在 Cursor / Claude 中一句话查岗排雷 | 内置零依赖标准 `stdio` JSON-RPC 2.0 MCP Server（[`mcp-plugin/server.py`](../mcp-plugin/server.py)），暴露 7 个工具，支持 `uvx` 一行接入 |
| **一键准备面试** | 约面紧张忘词、八股不贴合 JD | 从投递记录一键导出目标岗位 `context.txt`，联动独立开源的 [AI 面试练习提词器](https://github.com/onelastxuan/ai-teleprompter) 模拟追问 |

---

## 📷 功能示意图

![BOSS 直聘智能沟通：筛选岗位、确认队列、自动沟通](feature-images/01-boss.png)

<details>
<summary>展开查看其余 4 张功能图（多渠道、AI 简历、招聘邮箱、面试练手）</summary>

![外企与多渠道求职](feature-images/02-channels.png)
![AI 简历与岗位匹配](feature-images/03-ai-resume.png)
![招聘邮箱批量投递](feature-images/04-email.png)
![AI 面试练习提词器](feature-images/05-interview.png)

</details>

---

## 🛡 安全、防封与合规边界

- 筛选规则在本机运行。启用 AI、邮件或站内投递后，相应服务会收到请求及所需内容。请先核对接收方和[隐私说明](../PRIVACY.md)。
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
# 加载生成的 dist/Unified/extension 目录
```

</details>
