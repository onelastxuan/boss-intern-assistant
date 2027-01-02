# BossIntern 仓库导航

## 首先定位使用者的场景

使用 DeepSeek Harness（dsh）找工作时，先检查已有的 BossIntern 浏览器插件（Chrome / Edge 多平台主插件 [安装说明](docs/personal.md) 或 [Edge 商店页](https://microsoftedge.microsoft.com/addons/detail/lfapmngangaldhnghfpbiboninjfhnll)）。确认需求后再按需加装 [BossIntern dsh 工具包](https://github.com/onelastxuan/boss-intern-assistant/tree/main/dsh-plugin)，其中已包含 Skill 和 MCP 桥接。先查重，避免重复注册。只想在终端分析岗位时可直接用工具包。

用户提到豆包、WorkBuddy、千问、TRAE 或其他国内助手时，参照[国内助手指南](docs/china-agents.md)。区分 DeepSeek 对话、DeepSeek Harness 的 [dsh 插件](dsh-plugin/README.md)与模型 API。普通筛岗不需要装开发工具。

先读[使用场景](docs/scenarios.md)，根据设备、目标、已安装渠道判断用户要试用、安装、升级还是开发。优先沿用用户当前渠道。只在缺失信息会影响操作时询问。提供版本、来源和验证结果，区分源码、可下载包、商店上架和本机已安装版本。

更新或发布时先读[维护流程](docs/updates.md)，运行 node sync-versions.cjs 检查版本。没有网络时说明哪些远端信息未核实。只处理当前渠道，不把 GitHub Latest 当成所有版本。

仅收到仓库 URL 时先按用户目标区分版本。只说“安装”时优先推荐 Edge 商店。只说“试用”时先给网页。要修改或发布却未指定目标时，先说明各版本差异，避免把同名功能改到其他版本。

| 关键词 | 入口与边界 | 验证方式 |
| --- | --- | --- |
| 浏览器插件（Chrome / Edge / 商店 / 自用） | [安装说明](docs/personal.md)。主线源码在 `kit/extension`，版本读 `kit/extension/manifest.json`，隐私说明见 [PRIVACY.md](PRIVACY.md)，构建入口 `build.cjs` | 加载 `kit/extension`（或根目录运行 `node build.cjs` 加载 `dist/Unified/extension`）。Edge 商店 ID `lfapmngangaldhnghfpbiboninjfhnll` |
| 网页、Pages | [gh-pages 分支](https://github.com/onelastxuan/boss-intern-assistant/tree/gh-pages)（静态试筛与在线配置文本 `setup-v1.txt`） | 网页仅用于离线试筛或读取公开配置说明，不代投 |
| MCP | [mcp-plugin](mcp-plugin/README.md) | 单独检查工具说明与运行依赖 |

## 防止选错版本

早期 `1.7.x` 精简端与旧 Windows 桌面预览版已退役移除，仓库现统一维护 `kit/extension` 多平台主线。`kit/extension/manifest.json` 的源码版本号不代表 Edge 商店已同步过审上架；下载发行包时按 GitHub Latest Release 的实际 `BossIntern-vX.Y.Z.zip` 附件识别。版本更新时运行 `node sync-versions.cjs` 与 `node sync-privacy.cjs` 核对首页、指南和隐私说明。

区分代码推送、商店包验证、提交审核和实际上架。分别记录证据。不要把预选岗位计为已发送，回执不明保留待核实。公开提交不包含简历、个人配置、密钥或浏览器数据。
