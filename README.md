# BossIntern 1.1.0 · 求职工作台

[下载聚合版 ZIP](https://github.com/onelastxuan/boss-intern-assistant/releases/download/v1.1.0/BossIntern-v1.1.0.zip)

一个扩展包含 BOSS 直聘、外企在华岗位、简历和邮件。标题栏的“反馈 QQ 群”可展开查看群号和二维码。

- 顶部选择实习或全职，切换会清除当前勾选。全职模式跳过实习专用渠道和日薪条件，依据职位名、类型等信号筛选，可能漏掉未标明类型的岗位。自行粘贴的招聘邮箱按输入名单处理，不校验岗位类型。
- 分别设置 BOSS 城市、关键词和外企待投岗位，在“同时投递”页确认两条队列。保持页面打开。两个渠道各自去重，跨渠道同一岗位请自行核对。BOSS 每日默认最多尝试 100 次，按北京时间计算。
- 无需 Muse 或模型也能使用本地筛选与邮件模板。

## 招聘邮箱 Skill · 可独立安装

[下载通用 Skill](https://github.com/onelastxuan/boss-intern-assistant/releases/download/job-mail-v1.0.0/JobMailKit-v1.0.0.zip) · [安装与使用](skills/README.md) · [查看源码](skills/job-mail-batch)

Windows 解压后双击 install.cmd，安装到已存在的 DSH 和 Codex 配置目录。其他支持 SKILL.md 的客户端可手动导入。借助客户端搜索小红书或官网公开招聘帖，本地提取邮箱、核验去重、生成带 PDF 的草稿。发信需另行配置 SMTP 并明确授权。脚本使用 Python 3.9+ 标准库，无需 Muse。

## 安装与升级

1. 在 Releases 下载上面的发行包，解压到固定目录。Chrome、Edge、Brave 分别打开 chrome://extensions、edge://extensions、brave://extensions，开启开发人员模式，加载解压后的 **extension** 文件夹。不要加载仓库源码根目录。
2. 升级前可在旧版导出配置和历史 CSV。要保留原有浏览器本地数据，先备份原扩展目录，再将新版 extension 的内容放入原路径，重新加载并刷新职位页。更换路径、浏览器或扩展 ID 后不会自动继承历史。旧整合版用户请重新核对活跃度和每日限额。不要同时启用两版。
3. 登录 BOSS 后在职位页打开扩展，选城市和行业，先点仅预览。空关键词仅限预览。确认条件后再沟通。平台默认招呼不附 PDF。商汤部分 AI 研究岗允许行业和规模缺失。遇验证、异常或回执不明时请人工核对。
4. 弹窗顶部打开工作台。首次使用先检查方向和简历。可导入不超过 1.8 MB 的文字 PDF，扫描件需人工核对。牛客可能要求登录，实习僧需要自己的商户凭据。工作台沿用浏览器网络，自动模式查新前尝试访问 Greenhouse，失败时只查国内。也可手动选全部渠道。检测结果只代表该站点。LinkedIn 仅打开搜索页。Greenhouse、Lever 的自动申请会实际提交资料，请先检查岗位和附件。

## 可选模型与邮件

默认关键词匹配无需密钥。选择服务后核对地址，填写该服务可用的模型 ID 和密钥，点测试连接。仅支持兼容 Chat Completions 的非流式文本接口。预设名称可编辑，可用性和费用取决于账号。密钥保存在当前浏览器会话。在“简历 / API / 邮件”页手填或导入 JSON（字段 base_url、api_key、model）或单服务 .env（例如 OPENAI_BASE_URL、OPENAI_API_KEY、OPENAI_MODEL）。核对目标地址再测试。请勿上传自己的密钥文件。

简历分析发送 PDF 前六页提取的文字和意向，尝试遮盖常见手机号、邮箱，仍可能包含个人信息。可选择采纳简介或推荐的 BOSS 关键词。岗位初筛发送条件、简介和岗位信息。AI 写信发送简介、求职类型和岗位名，收件地址与 PDF 在本地确定。请仅使用信任的服务。

免预览投递每行填一个邮箱，空格后填岗位或使用默认岗位。选择本地模板或 AI 写信，核对发件人、附件和待发数，勾选本批免预览后点“一键发送”即逐封发信。AI 可能写错经历。已发及待核实地址跳过，异常中止，可停止后续邮件。请保持页面打开。模型密钥无法代替邮箱授权。

邮箱快捷入口打开网页版。导出 EML 不需要邮件组件。Windows 直接发送需运行压缩包根目录 setup.cmd，填扩展 ID、SMTP 主机、邮箱、授权码和浏览器。qq、163 和 gmail 是主机别名。仅支持端口 587 和 STARTTLS 且允许应用密码的账号，服务商不支持时请改用草稿。组件为当前 Windows 用户保存加密凭据，重新配置会替换旧账号。发送前核对收件人和 PDF，SMTP 接收不保证送达。

## 构建和验证

Node.js 22 下在仓库根目录执行 `node build.cjs`，输出 dist/Unified。src 是共享的 BOSS 源码，kit/extension 是工作台模板。请使用构建产物。执行 `node --test test/*.test.js` 运行离线测试。Firefox 和 Safari 未适配。

基于 BossAutoApply 0.4 修改，保留原 MIT 许可与第三方许可。
