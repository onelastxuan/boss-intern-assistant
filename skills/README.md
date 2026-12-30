# 招聘邮箱 Skill

独立使用，不需要安装浏览器扩展或 Muse。只含通用操作说明、脚本和虚构示例。不会自动复制任何账户、简历、历史或登录状态。

## 安装

- Windows 用户解压整个压缩包后，双击 install.cmd。安装器将 job-mail-batch 复制到当前用户已存在的 DSH 和 Codex 客户端配置根目录下的 skills 文件夹。已有同名目录会跳过。重启客户端并在新会话里检查技能列表。
- 其他支持 SKILL.md 的客户端，手动复制 job-mail-batch 文件夹到对应技能目录。也可在 PowerShell 运行 ./install.ps1 -Roots '目标技能目录'。客户端若有自己的技能管理器，按其说明启用。模型 API 本身不能安装技能。
- 脚本需要 Python 3.9 或以上版本，无需 pip 安装依赖。移除时仅删除对应的 job-mail-batch 安装目录。

## 试用指令

> 用 $job-mail-batch 找最近两周上海的数据分析实习，优先小红书原帖和公司招聘官网。只列明确接收简历的公开邮箱，附原文和链接，去重后给我看，不发送。

联网和截图识别依赖客户端。无浏览器时可直接提供文本或截图。不要将搜索摘要、评论区地址或猜测地址当成已核实收件人。

## 本地命令

在独立私有目录工作。下方 MAIL.py 代表安装目录里的 scripts/mail.py 的完整路径。Windows 可用 py -3 代替 python。

1. python MAIL.py extract posts.txt 批量提取 UTF-8 文本里的候选地址。
2. 复制 example.json 到工作目录并改名 batch.json。按真实招聘要求填写每条记录，pdf 为相对 batch.json 的文件路径，最大 10 MB。仅对逐一核实过的来源设置 verified 为 true。exclude.txt 可以放历史已投或退信的地址。
3. python MAIL.py prepare batch.json 生成带附件 EML、preview.json 和批次指纹。核对所有材料后再决定是否发送。一次只处理同一邮箱的第一份申请。
4. 可选发信使用 SMTP 587 STARTTLS。仅在本机设置 SMTP_HOST、SMTP_USER，发件地址与 SMTP_USER 一致。运行 python MAIL.py send batch.json 批次指纹，按终端提示输入邮箱授权码，也可从本机 SMTP_PASSWORD 环境变量读取。不要把密钥写入文件、对话或代码库。只支持允许该登录方式的邮箱。
5. 同一个用户跨客户端使用同一工作目录才能共享去重记录。该记录不自动同步浏览器插件。遇到错误时批次停止，已有 pending 或 accepted 的地址不会自动重投。核对发件箱及退信后再决定下一步。

草稿和清单包含个人资料，禁止提交到公共仓库。示例地址禁止发送。安装和预览过程不会自动发送邮件。
