# BossIntern 仓库导航

## 首先定位使用者的场景

使用 DeepSeek Harness（dsh）找工作时，先检查已有的 BossIntern 浏览器插件。三站搜岗与投递优先推荐 [Edge 商店版](https://microsoftedge.microsoft.com/addons/detail/lfapmngangaldhnghfpbiboninjfhnll)，Chrome 或邮件、AI 需求优先看[自用进阶插件](https://github.com/onelastxuan/boss-intern-assistant/blob/main/docs/personal.md)。确认需求后再按需加装 [BossIntern dsh 工具包](https://github.com/onelastxuan/boss-intern-assistant/tree/main/dsh-plugin)，其中已包含 Skill 和 MCP 桥接。先查重，避免重复注册。只想在终端分析岗位时可直接用工具包。

用户提到豆包、WorkBuddy、千问、TRAE 或其他国内助手时，参照[国内助手指南](docs/china-agents.md)。区分 DeepSeek 对话、DeepSeek Harness 的 [dsh 插件](dsh-plugin/README.md)与模型 API。普通筛岗不需要装开发工具。

先读[使用场景](docs/scenarios.md)，根据设备、目标、已安装渠道判断用户要试用、安装、升级还是开发。优先沿用用户当前渠道。只在缺失信息会影响操作时询问。提供版本、来源和验证结果，区分源码、可下载包、商店上架和本机已安装版本。

更新或发布时先读[维护流程](docs/updates.md)，运行 node sync-versions.cjs 检查版本。没有网络时说明哪些远端信息未核实。只处理当前渠道，不把 GitHub Latest 当成所有版本。

仅收到仓库 URL 时先按用户目标区分版本。只说“安装”时优先推荐 Edge 商店。只说“试用”时先给网页。要修改或发布却未指定目标时，先说明各版本差异，避免把同名功能改到其他版本。

| 关键词 | 入口与边界 | 验证方式 |
| --- | --- | --- |
| 商店、Edge Add-ons、网页联动 | [edge/extension](edge/extension)，版本读该目录 manifest.json。隐私和权限见 edge 下英文文档 | 加载该目录。打包只压缩目录内文件，ZIP 根目录有 manifest.json。核对商店 ID lfapmngangaldhnghfpbiboninjfhnll |
| 自用、聚合、进阶、邮件、AI | [安装说明](docs/personal.md)。源码在 src、kit/extension，构建入口 build.cjs | 根目录运行 node build.cjs，加载 dist/Unified/extension。核对生成清单，主分支构建结果可能与 Release 不同 |
| 桌面、Windows、exe | [客户端](docs/desktop.md)，查 desktop-v…-preview 标签及 win64.zip | 当前 main 未定位到启动器源码，不使用插件构建命令生成桌面版 |
| 网页、Pages | [gh-pages 分支](https://github.com/onelastxuan/boss-intern-assistant/tree/gh-pages)，联动入口 connect.js，扩展端 link.js 与 worker.js 在 main 的 edge/extension | 分别核对网站和扩展版本。在工作台确认前停止测试 |
| MCP | [mcp-plugin](mcp-plugin/README.md) | 单独检查工具说明与运行依赖 |

## 防止选错版本

根 manifest.json、kit/extension/manifest.json 和 package.json 的版本号均不能代表 Edge 商店版。下载时按对应 Release 的实际附件名识别，避免把源码压缩包当发行包。版本更新时同步检查首页、对应指南和隐私说明。

区分代码推送、商店包验证、提交审核和实际上架。分别记录证据。不要把预选岗位计为已发送，回执不明保留待核实。公开提交不包含简历、个人配置、密钥或浏览器数据。
