---
name: boss-intern-workbench
description: >-
  本地优先的求职与面试工作台技能（速投 → 面试工作台 / BossIntern）。
  支持企业 S/A/B/C/D 排雷分级、外企在华公开岗位实时查新、跨渠道本地投递防重账本、
  以及一键生成针对目标 JD 的高压模拟面试上下文。适用于实习、校招与全职求职。
---

# BossIntern AI 插件工作流（零 API 额外费用 · 100% 本地）

当用户需要筛选岗位、排查外包/未融资公司、查找外企在华开放岗、记录/查重投递进度或针对特定 JD 备面时，按以下流程调用 `boss-intern-mcp` 工具：

1. **排雷与分级**：调用 `score_and_filter_company` 判断目标公司与职位是否命中头部大厂（`S/A`）、成长团队（`B`）、资料不足/未融资（`C`）或外包/中介/培训/电销雷区（`D`）。
2. **外企公开岗查新**：调用 `fetch_foreign_china_jobs` 拉取经过实测的在华外企公开 Greenhouse 岗位（支持 `mode: intern | full | all` 与关键词过滤）。
3. **跨渠道防重与复盘**：投递前先调 `check_and_record_application(operation="check")` 查重，投递后调 `add` 记入本机 `~/.boss-intern/tracker.json`，复盘时调 `stats` 查看各渠道汇总。
4. **投递 → 备面闭环**：拿到面试或准备冲刺核心岗时，调 `generate_interview_context` 结合目标 JD 与用户简历，直接在当前对话里开启 5 轮递进式高压模拟追问。

## 合规与安全红线
- 严禁上传或外传用户简历原文、手机号、邮箱、Cookie 或任何登录凭据。
- 涉及真实平台（BOSS 直聘 / 牛客 / 邮箱）投递或发信时，必须由用户本人最终确认，绝不绕过任何验证码或平台风控。
