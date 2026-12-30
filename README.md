# BossIntern 1.0.1 · 实习求职工作台

[下载国内版](https://github.com/onelastxuan/boss-intern-assistant/releases/download/v1.0.1/BossIntern-v1.0.1-CN.zip) · [下载国际版](https://github.com/onelastxuan/boss-intern-assistant/releases/download/v1.0.1/BossIntern-v1.0.1-Global.zip)

选一个版本安装即可。两个版本共用同一套 BOSS 筛选、城市队列、活跃度、统计、去重、暂停和每日限额逻辑。每日默认最多尝试 100 次，按北京时间计算，预览不占额度。该数字仅是本地设置。

| 功能 | 国内版 CN | 国际版 Global |
| --- | --- | --- |
| BOSS、牛客、实习僧 | 支持 | 支持 |
| PDF 简历、邮件草稿、可选 SMTP 组件 | 支持 | 支持 |
| DeepSeek、千问、Kimi、自定义兼容接口 | 支持 | 支持 |
| Greenhouse、Lever、Workday、SmartRecruiters | 关闭 | 支持在华实习岗位检索 |
| OpenAI、Claude、Gemini 接口预设 | 无 | 支持 |
| QQ、163 邮箱快捷入口 | 支持 | 支持 |
| Gmail 和 LinkedIn 手动入口 | 无 | 支持 |

## 招聘邮箱 Skill · 可独立安装

[下载通用 Skill](https://github.com/onelastxuan/boss-intern-assistant/releases/download/job-mail-v1.0.0/JobMailKit-v1.0.0.zip) · [安装与使用](skills/README.md) · [查看源码](skills/job-mail-batch)

Windows 解压后双击 install.cmd，安装到已存在的 DSH 和 Codex 配置目录。其他支持 SKILL.md 的客户端可手动导入。借助客户端搜索小红书或官网公开招聘帖，本地提取邮箱、核验去重、生成带 PDF 的草稿。发信需另行配置 SMTP 并明确授权。脚本使用 Python 3.9+ 标准库，无需 Muse。

## 安装与升级

1. 在 Releases 下载上面的发行包，解压到固定目录。Chrome、Edge、Brave 分别打开 chrome://extensions、edge://extensions、brave://extensions，开启开发人员模式，加载解压后的 **extension** 文件夹。不要加载仓库源码根目录。
2. 升级前可在旧版导出配置和历史 CSV。要保留原有浏览器本地数据，先备份原扩展目录，再将新版 extension 的内容放入原路径，重新加载并刷新职位页。更换路径、浏览器或扩展 ID 后不会自动继承历史。旧整合版用户请重新核对活跃度和每日限额。不要同时启用两版。
3. 登录 BOSS 后在职位页打开扩展，选城市和行业，先点仅预览。空关键词仅限预览。确认条件后再沟通。平台默认招呼不附 PDF。商汤部分 AI 研究岗允许行业和规模缺失。遇验证、异常或回执不明时请人工核对。
4. 弹窗顶部打开工作台。首次使用先检查方向和简历。可导入不超过 1.8 MB 的文字 PDF，扫描件需人工核对。牛客可能要求登录，实习僧需要自己的商户凭据。国际版沿用浏览器网络，自动模式查新前尝试访问 Greenhouse，失败时只查国内。也可手动选全部渠道。检测结果只代表该站点。LinkedIn 仅打开搜索页。Greenhouse、Lever 的自动申请会实际提交资料，请先检查岗位和附件。

## 可选模型与邮件

默认关键词匹配无需密钥。选择服务后核对地址，填写该服务可用的模型 ID 和密钥，点测试连接。仅支持兼容 Chat Completions 的非流式文本接口。预设名称可编辑，可用性和费用取决于账号。密钥保存在当前浏览器会话。模型初筛会将条件与岗位摘要发往选择的服务。

邮箱快捷入口打开网页版。导出 EML 不需要邮件组件。Windows 直接发送需运行压缩包根目录 setup.cmd，填扩展 ID、SMTP 主机、邮箱、授权码和浏览器。qq、163 和 gmail 是主机别名。仅支持端口 587 和 STARTTLS 且允许应用密码的账号，服务商不支持时请改用草稿。组件为当前 Windows 用户保存加密凭据，重新配置会替换旧账号。发送前核对收件人和 PDF，SMTP 接收不保证送达。

## 构建和验证

Node.js 22 下在仓库根目录执行 `node build.cjs`，输出 dist/CN、dist/Global。src 是共享的 BOSS 源码，kit/extension 是工作台模板。请使用构建产物。执行 `node --test test/*.test.js` 运行离线测试，Windows 下执行 `node browser-check.cjs` 在三个浏览器的独立临时配置中检查两版。脚本使用默认安装路径。

本次验证使用 Chrome 159、Edge 159、Brave 158。覆盖加载、弹窗、工作台、模拟职位页存储和网络失败回退。未对真实账号发信、提交申请、调用付费模型或验证在线跨城投递。Firefox 和 Safari 未适配。

基于 BossAutoApply 0.4 修改，保留原 MIT 许可与第三方许可。
