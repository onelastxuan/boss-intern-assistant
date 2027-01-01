# 国内 AI 助手怎么用 BossIntern

## 豆包、DeepSeek 对话版、Kimi、通义千问、腾讯元宝、文小言、智谱清言、讯飞星火、秘塔 AI 搜索

复制下面整段，最后一句换成自己的需求即可。聊天助手能否读外链或操作电脑取决于当前客户端、模式和授权。

```text
请先读 https://github.com/onelastxuan/boss-intern-assistant/blob/main/AGENTS.md
再读 https://github.com/onelastxuan/boss-intern-assistant/blob/main/docs/scenarios.md
如果我在用 DeepSeek Harness，请先推荐适合我的 BossIntern 浏览器插件，再检查是否需要额外的 BossIntern Skill 和 MCP。不要重复安装。
如果打不开链接，请明确告诉我。按下面的说明选一个最适合我当前设备的版本，只给第一步、验证方法和遇到问题怎么办。已有安装时优先沿用，先核对渠道再更新。
只想筛选用网页 https://onelastxuan.github.io/boss-intern-assistant/
想在电脑上联动 BOSS、牛客和实习僧，选 Edge 商店版，网页自动开三站需要兼容 1.7.9 的版本。
需要邮件或可选 AI，选 GitHub 自用进阶插件。想隔离浏览器环境可选 Windows x64 预览版。只想让 AI 分析岗位可直接用我粘贴的文字。
不要索取密码、验证码或密钥。先用样例验证，停在投递确认前。没有操作权限时给出步骤。
我的情况是 Windows + Edge，想找上海的数据分析实习，排除销售和中介。
```

**手机上只想筛岗位**，可以直接发「帮我把以下招聘信息按公司、职位、城市、实习天数和风险点整理成表，缺失处写未知，不要代投」，再粘贴已去除个人信息的招聘文字。

## 有工作目录或编程能力的助手

| 工具 | 怎么开始 | 怎么检查 |
| --- | --- | --- |
| 腾讯 WorkBuddy、CodeBuddy | 用项目模式打开仓库根目录，查看 [CODEBUDDY.md](../CODEBUDDY.md)。只用聊天窗口时粘贴上面的指令 | [WorkBuddy 项目说明](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project) |
| DeepSeek Harness（dsh） | 编辑项目时明确指定先读 [AGENTS.md](../AGENTS.md)。想用工具筛岗时按 [dsh 插件说明](../dsh-plugin/README.md)配置 uvx 和插件 | 在新会话中检查是否出现 score_and_filter_company，用虚构公司测试。安装工具包无需假定根目录规则已加载 |
| 通义 Qwen Code | 在仓库根目录打开会话，入口为 [QWEN.md](../QWEN.md) | [项目记忆说明](https://qwenlm.github.io/qwen-code-docs/en/users/features/memory/) |
| 字节 TraeWork | 在规则导入设置里打开「将 AGENTS.md 包含在上下文中」，重新开始会话 | [项目规则说明](https://docs.trae.cn/work_rules) |
| TRAE IDE、Kimi Code、通义灵码、百度 Comate、华为 CodeArts 等 | 在能访问仓库的项目会话中明确引用 AGENTS.md。若界面支持添加上下文，直接选择该文件和 docs/scenarios.md | 先问它「我只想在手机上试筛，需要安装什么？」应优先给网页。再问邮件投递应选哪版，应答自用进阶插件 |

## 判断助手有没有读对

让助手列出它实际读到的文件和推荐理由。能看到仓库不代表能控制本机浏览器。安装扩展、登录招聘网站和确认投递分别核对。三站联动由 [Edge 扩展](../edge/README.md)执行。仅接入 MCP 不会自动获得三站账号操作权限。
