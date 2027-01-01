# Microsoft Edge 官方扩展商店 · 上架提审清单（免费 · 国内免梯子直连）

> **为什么必须先上 Edge 商店？**  
> 1. 微软 Edge 扩展商店开发者注册 **完全免费**（Chrome 商店需 $5 美金海外卡）；  
> 2. **中国大陆无需梯子直接访问**，一键点「获取」自动安装并自动静默更新，彻底消灭“打不开 GitHub + 开开发者模式”的 95% 流失断崖；  
> 3. 自带微软官方审核安全背书，显著降低大学生怕盗号/封号的心理防线。

---

## 一、提审前 3 项准备
1. **打包纯净扩展 ZIP**：只压缩 `extension/` 目录内文件（确保 `manifest.json` 在 ZIP 根目录，删掉测试脚本和本地备份文件夹）。
2. **隐私政策链接**：把本仓库的 `PRIVACY.md` 推到 GitHub `main` 后，直接填 Raw/Blob 公开链接：`https://github.com/onelastxuan/boss-intern-assistant/blob/main/PRIVACY.md`。
3. **图标与截图**：准备 `128x128` 清晰扩展图标 + 3–5 张 `1280x800` 功能截图（直接用 `docs/feature-images/01-boss.png`～`05-interview.png` 缩放至 `1280x800` 即可）。

---

## 二、商店元数据（直接复制粘贴进 Microsoft Partner Center）

- **扩展名称**：`速投 → 面试工作台（BossIntern）`
- **简短说明（Short Description）**：
  > 免费开源的本地求职效率工作台：支持 BOSS 直聘与牛客岗位筛选、跨渠道投递防重与面试上下文导出，100% 本地运行。
- **详细说明（Description）**：
  > **速投 → 面试工作台（BossIntern）** 是一款 MIT 协议免费开源的本地求职效率工具，面向实习、校招与全职求职者，帮助减少多平台反复筛选、漏记进度与重复投递的时间消耗。
  >
  > **核心功能：**
  > - **BOSS 直聘效率辅助**：多城市队列筛选、关键词与离线匹配分档、先预览再沟通、每日配额控制与当前页续投。
  > - **牛客实习偏好筛选**：自定义优先公司、屏蔽公司、目标职位词与排除词，提供「精选 / 均衡 / 广投」三档企业筛选，支持多页翻页查找。
  > - **外企在华岗位（实验性）**：聚合 Greenhouse / Lever / Workday 等公开招聘看板，与国内主渠道独立运行。
  > - **跨渠道投递账本**：自动汇总去重、支持 CSV 导出复盘，并可一键导出目标岗位上下文用于本地面试模拟练习。
  > - **可选 AI 辅助**：基础筛选无需 AI；可按需接入自己的兼容模型 API（支持本地 Ollama），接口不可用时自动回退本地规则。
  >
  > **隐私与安全承诺：**
  > - 100% 运行在用户本地浏览器会话中，无商业后端，不托管账号密码，不上传个人简历或聊天记录。
  > - 所有规则与配额均由用户自主设置并显式触发，遇到平台安全验证或复杂表单自动暂停交由人工确认，绝不绕过任何平台风控。
- **分类（Category）**：`Productivity（效率）`
- **权限审核说明（Notes for certification，写给微软审核员看，极大提升一次过审率）**：
  > This extension is an open-source, local-first job-search productivity workbench (MIT License).
  > - `storage`: Stores user-configured job filters, preferences, and local deduplication records on-device only. No data is sent to any developer server.
  > - `scripting` / `activeTab`: Runs only when the user explicitly clicks Preview or Apply on supported recruiting websites (zhipin.com, nowcoder.com, public ATS boards) to filter visible job cards and assist user-confirmed actions.
  > - `optional_host_permissions`: Requested only if the user voluntarily configures their own third-party LLM API endpoint for optional resume/JD analysis.
  > - The extension never bypasses CAPTCHAs, login gates, or platform rate limits; it pauses automatically for manual user verification whenever any challenge appears.
