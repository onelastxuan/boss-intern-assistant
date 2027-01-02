# 版本更新与文档维护

## 更新前

先按[使用场景](scenarios.md)确认目标。只更新对应渠道。保留旧包与用户数据。先检查下载和源码版本，再决定是否需要发布。

## 版本核对

在 main 根目录使用 Node.js 和已登录的 GitHub CLI。

- node sync-versions.cjs 只读核对。读取 `kit/extension/manifest.json` 和 GitHub Releases，选择最高稳定插件版本，检查 `BossIntern-vX.Y.Z.zip` 附件是否上传。版本不符或链接过期返回非零。
- node sync-versions.cjs --write 更新首页源码版本与发行下载链接。脚本不提交、不发布。若标签命名变化、缺包或发生降级，先人工检查。
- 重新运行只读核对并检查 git diff。按需更新操作截图、安装说明和使用场景。核对通过后提交文档。

## 发布清单

| 变动 | 必须核对 |
| --- | --- |
| 多平台浏览器插件（GitHub & Edge 商店） | `kit/extension/manifest.json`、`PRIVACY.md`、`vX.Y.Z` 标签及 `BossIntern-vX.Y.Z.zip`。Edge 商店上线状态以 Partner Center 为准 |
| 网页配置与试筛 | `gh-pages` 分支的静态试筛页与 `setup-v1.txt` |
| 用户场景或产品入口改变 | 同步 `README.md`、`AGENTS.md`、`docs/scenarios.md` 及 `docs/personal.md`。各智能体入口保持短链接，避免重复维护规则 |

可将 node sync-versions.cjs 接在自己的发布脚本末尾。仓库当前不会在发版后自动写回主分支。
更新助手适配时，请核对 [国内助手指南](china-agents.md)、根目录项目指引与 dsh-plugin 的技能说明。保留聊天窗口可复制的简版指令。

## 多平台扩展隐私政策

Edge 商店和 GitHub 共用 https://github.com/onelastxuan/boss-intern-assistant/blob/main/PRIVACY.md 。历史版本快照保留在 `docs/` 下做合规存档。

发布前用 node sync-privacy.cjs --write 生成版本与权限区块。核对最终 ZIP 与 kit/extension 的一致性。逐项检查自动请求、接收方、简历和凭据、存储期限、发送条件与撤回方式，更新英文正文和已核查版本。运行 node sync-versions.cjs 并检查差异。每个新克隆运行 git config --local core.hooksPath .githooks 后，提交时自动同步清单区块。推送 main 后 GitHub Actions 也会核对并补写清单区块。自动同步，不能代替正文审查或更新 Partner Center 表单。
