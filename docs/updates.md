# 版本更新与文档维护

## 更新前

先按[使用场景](scenarios.md)确认目标。只更新对应渠道。保留旧包与用户数据。先检查下载和源码版本，再决定是否需要发布。

## 版本核对

在 main 根目录使用 Node.js 和已登录的 GitHub CLI。

- node sync-versions.cjs 只读核对。读取 Edge 的 manifest 和 GitHub Releases，分别选择最高稳定插件版本及最高 Windows 预览版本，检查附件是否上传。版本不符或链接过期返回非零。
- node sync-versions.cjs --write 更新首页源码版本、两类下载链接和指南中的发行入口。脚本不提交、不发布。若标签命名变化、缺包或发生降级，先人工检查。
- 重新运行只读核对并检查 git diff。按需更新操作截图、安装说明和使用场景。核对通过后提交文档。

## 各渠道发布清单

| 变动 | 必须核对 |
| --- | --- |
| Edge 源码 | edge/README.md、隐私政策、权限说明与实际行为。脚本只检查标题版本，内容需人工复核。商店上线状态以 Partner Center 为准 |
| 自用插件 | vX.Y.Z 标签及 BossIntern-vX.Y.Z.zip。核对包内 manifest 与使用说明 |
| Windows | desktop-vX.Y.Z-preview 标签及 BossIntern-Desktop-X.Y.Z-win64.zip。验证启动、登录环境与更新后的记录保留情况 |
| 网页联动 | gh-pages 的网页与 main 的扩展分别验证。保留旧版提示。只搜岗，止于确认页 |
| 用户场景或产品入口改变 | 同步 README、AGENTS.md、docs/scenarios.md 及对应指南。各智能体入口保持短链接，避免重复维护规则 |

可将 node sync-versions.cjs 接在自己的发布脚本末尾。仓库当前不会在发版后自动写回主分支。
更新助手适配时，请核对 [国内助手指南](china-agents.md)、根目录项目指引与 dsh-plugin 的技能说明。保留聊天窗口可复制的简版指令。

## 多平台扩展隐私政策

商店和 GitHub 共用 https://github.com/onelastxuan/boss-intern-assistant/blob/main/PRIVACY.md 。独立精简版继续使用 edge/PRIVACY.md。旧版本快照保留。

发布前用 node sync-privacy.cjs --write 生成版本与权限区块。核对最终 ZIP 与 kit/extension 的一致性。逐项检查自动请求、接收方、简历和凭据、存储期限、发送条件与撤回方式，更新英文正文和已核查版本。运行 node sync-versions.cjs 并检查差异。每个新克隆运行 git config --local core.hooksPath .githooks 后，提交时自动同步清单区块。推送 main 后 GitHub Actions 也会核对并补写清单区块。自动同步，不能代替正文审查或更新 Partner Center 表单。
