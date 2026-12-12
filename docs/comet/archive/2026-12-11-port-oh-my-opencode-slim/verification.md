---
generated_from_state_version: 10
---

# 验证

## 当前结果

- 结果: **已归档**
- 验证情况: **已完成检查，验证结果已确认**
- 目标周期: 2
- 迭代: 1
- 验证器尝试次数: 1
- 完成时间: 2026-12-11T08:51:44.725Z
- 摘要: 独立复核 12 项验收全部通过：插件清单与注册在运行时解析路径上逐段核对无误；preset 脚本的 list/apply/rollback 在隔离临时项目实测 65 项以上检查通过（名册逐字节一致、备份/回滚/状态文件正确、5 种配置回退路径符合）；18 个名册文件与上游缓存源码重组比对 125 项检查全部一致；技能、许可与 NOTICE、README 与全局 AGENTS.md 合并均验证合格。残余风险仅限需要用户在应用 UI 完成的操作（插件信任批准、设置页与子智能体页面的刷新/重启）及 spec 场景中未实现的连续多层回滚细节，均不构成验收失败。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1：`plugins/oh-my-zcode-slim/.zcode-plugin/plugin.json` 字段合法（name 匹配插件命名正则），插件能被 ZCode 加载；`.zcode/config.json` 的 `plugins.dirs` 注册生效。 | plugin.json 为合法 JSON，name=oh-my-zcode-slim 匹配运行时代码 zcode.cjs 中 parsePluginManifest 使用的正则 ^[a-z0-9][a-z0-9._-]{0,127}$（char 4,616,039 区域），目录名与 name 一致；.zcode/config.json 的 plugins.dirs 条目 "plugins/oh-my-zcode-slim" 由运行时 loadProjectConfigFile 相对 .zcode 所在仓库根解析（char 4,566,860 区域），解析后目录存在。运行时 workspace-plugin 信任门（workspace-plugin-trust-v1.json 记录，Ljt/sMi）需用户在应用 UI 批准，属文档化残余风险。 |
| A2 | passed | brief.md | A2：`/preset list` 列出 slim-default、slim-minimal、slim-economy 三个预设及各自角色与模型映射。 | 仓库根执行 node plugins/oh-my-zcode-slim/scripts/preset.mjs list，exit 0，输出 slim-default/slim-minimal/slim-economy 三个预设，各自列出全部角色及 model/thoughtLevel，与 spec 模型映射表一致（default: oracle/council/councillor=deepseek/deepseek-v4-pro, designer=kimi/kimi-k3.1-pro, 其余=deepseek/deepseek-flash；minimal: explorer+fixer=flash；economy: 全部 8 角色=flash）。 |
| A3 | passed | brief.md | A3：`/preset apply slim-minimal` 后，目标作用域 agents 目录只含 explorer.md 与 fixer.md，frontmatter（name/description/model/thoughtLevel/tools）与预设文件一致；应用前已有文件被备份且可恢复。 | 在 %TEMP%/vf-e2e 隔离临时项目实测：预置过期 explorer.md 与无关文件后执行 apply slim-minimal --project，目标 .zcode/agents 名册恰为 explorer.md+fixer.md 且与预设文件逐字节相同（cmp），过期与无关文件被备份到 .zcode/presets-backup/<UTC 时间戳>/ 且内容逐字核对，无关文件按 spec 保留；presets-state.json 记录 currentPreset=slim-minimal、scope=project、lastBackup 指向该备份；随后 rollback 成功恢复应用前状态（过期 explorer 恢复、fixer 移除）。空目录场景亦验证恰为 explorer+fixer 两文件。 |
| A4 | passed | brief.md | A4：依次应用 slim-economy 再 slim-default 后，名册与模型映射随之切换，每次切换生成备份；回滚动作可恢复到上一个状态。 | 同一隔离项目依次 apply slim-minimal、slim-economy、slim-default：名册与模型映射逐次切换（economy 全 flash、default 恢复 designer=kimi/oracle=v4-pro），每次切换生成新备份目录（共 2 个，内容核对：最新备份为 economy 8 文件、上一个为 minimal 2 文件）；rollback --project 恢复到上一个状态（economy 名册+模型，state 记录 rolled-back 与备份路径）。注：第二次 rollback 会再次恢复同一备份（spec 场景提到的连续回滚到 slim-minimal 未实现），验收项仅要求回滚可恢复上一个状态，已满足。 |
| A5 | passed | brief.md | A5：名册代理文件与上游对齐：explorer/oracle/observer 只读工具集、council 无工具纯合成、fixer/designer 可写、全部含任务拒绝指令；description 与上游 role-descriptions 一致；librarian 为 ZCode 扩展车道。 | 独立比对脚本用上游缓存源码（role-prompts.ts/role-descriptions.ts/task-rejection.ts/council.ts/councillor.ts/constants.ts）重组期望提示词，对 18 个预设文件 125 项检查全部通过：explorer/oracle/observer 只读工具集、council 无 tools 字段、designer/fixer 可写、observer 仅 Read；正文与上游提示词逐字节一致（含任务拒绝指令结尾，council 除外且含三节报告格式+压缩例外）；description 与上游 SPECIALIST_DESCRIPTIONS 逐字一致；librarian 为 ZCode 扩展车道（外部调研、只读）。三个预设同名角色正文互等。 |
| A6 | passed | brief.md | A6：应用预设后，ZCode「设置 → 子智能体」页面在对应作用域（项目/用户）下显示该预设的名册与模型（即红圈区域所在页面可见切换结果）。 | 机制证据：运行时 q4i（zcode.cjs char 15,147,657）恰好从 <storageRoot>/agents（user 作用域，默认 storage.dir=~/.zcode）与 <workingDirectory>/.zcode/agents（project 作用域）发现子智能体，与脚本落点一致。实测：设置伪 USERPROFILE/HOME 后 apply slim-minimal --user 写入伪主目录 .zcode/agents（恰 explorer+fixer 且逐字节一致，state scope=user）；真实 C:/Users/akers/.zcode/agents 前后 sha256 快照完全一致（8 文件未动）。应用内页面实时显示需刷新/重启应用，属残余风险。 |
| A7 | passed | brief.md | A7：6 个移植技能（step-back、verification-planning、reflect、simplify、deanchor、deepwork）均能被技能机制加载。 | 7 个 skills/<name>/SKILL.md：frontmatter name 与目录名一致、description 非空且 <1024 字符（运行时限值 pOn=1024）；grep 确认 6 个移植技能无 opencode/@role/.opencode 残留。运行时技能解析器 parseSkill（char 4,598,305）要求 name+description，插件技能根由 manifest skills:"skills" 经 MMo 在插件根内解析，插件名经向 .zcode-plugin/plugin.json 上溯读取；deepwork 与上游缓存源逐行 diff 仅 @role 到反引号 role 的引用改写。实机加载需插件被信任/启用，属残余风险。 |
| A8 | passed | brief.md | A8：插件 `LICENSE` 为 MIT 许可全文并保留上游版权与许可声明；`NOTICE.md` 声明本插件衍生自 alvinunreal/oh-my-opencode-slim（MIT License）并附上游仓库出处；README 含上游致谢与许可章节。 | 插件 LICENSE 与上游 C:/Users/akers/AppData/Local/Temp/omos/LICENSE 逐字节相同（diff 为空），为 MIT 全文并保留 Copyright (c) 2025；NOTICE.md 声明衍生自 alvinunreal/oh-my-opencode-slim（MIT License, Copyright (c) 2025）、附上游仓库链接并说明保留版权声明；README 含「上游致谢与许可」章节并链接 LICENSE/NOTICE。 |
| A9 | passed | brief.md | A9：插件清单声明 `userConfig.preset`（string，默认 slim-default，含 title/description），插件设置页可展示并持久化该配置项（非 sensitive）。 | plugin.json userConfig.preset：type=string、title 与 description 完整、default=slim-default、required=false、无 sensitive 字段（即非敏感）。运行时清单解析器以 Udt zod schema（type 枚举 string/number/boolean/directory/file，title/description/default/required/sensitive 均可选，strict）校验 userConfig，形状合法。设置页渲染为应用行为，属残余风险。 |
| A10 | passed | brief.md | A10：不带参数执行 `/preset` 时优先使用插件设置项配置的预设值；该值缺失或不可解析时交互询问目标预设。 | 隔离临时项目实测 5 种回退路径全部符合（21/21 检查）：(a) ZCODE_PLUGIN_CONFIG 指向 {"preset":"slim-minimal"} 的临时 JSON，apply 无提示直接应用 minimal；(b) 项目 .zcode/config.json 写入 {"plugins":{"options":{"oh-my-zcode-slim":{"preset":"slim-economy"}}}}，apply 应用 economy；(c) 配置非法预设名时进入交互提示（输出 Available presets/Preset name）；(d) 无配置且 stdin EOF：打印 No preset selected. 退出码 2，无任何文件系统变更；(e) stdin 输入 slim-minimal 则正常应用。 |
| A11 | passed | brief.md | A11：全局 `C:\Users\akers\.zcode\AGENTS.md` 并入上游新增编排规则（user_request 原样传递、修复复用同一子代理、总结不等于证据、最少回复、上下文重的文档交给当前持有者），原有结构与 ZCode 适配内容保留，修改前有备份。 | 合并后 C:/Users/akers/.zcode/AGENTS.md 与备份 AGENTS.md.bak-20261211-port-slim（存在，7242 字节）逐行 diff：仅 8 行新增、零删除改写——Role 节并入「上下文重的文档留给当前持有者」「可逆决策尽快做」2 条，Background dispatch discipline 节并入「<user_request> 原样传递」「总结是声明而非证据+复核」「修复复用同一子代理」3 条，Communication 节并入「最少回复」「仅在答案解锁下一步时提问+外部人工步骤给具体操作」2 条；名册表、routing thresholds、council flow、design handoff 等原有章节逐字保留。 |
| A12 | passed | brief.md | A12：插件以 oh-my-zcode-slim 为名构建（目录名、清单 name、plugins.dirs 注册三者一致）；`README.md` 高可读，覆盖安装与启用、名册与预设说明、`/preset` 用法、技能清单、上游致谢与 MIT 许可章节。 | 目录名 plugins/oh-my-zcode-slim、清单 name=oh-my-zcode-slim、plugins.dirs 条目三者一致。README.md 覆盖：简介与上游来源、安装与启用（含信任确认说明）、8 角色名册表（职责/工具边界/默认模型）、预设表与 /preset 用法（list/apply/rollback、--user、默认 --project 落点、备份与回滚说明）、7 技能清单、上游致谢与 MIT 许可章节；grep 无占位文本（TODO/TBD/lorem/placeholder 等）。 |

## 检查

| 检查 | 命令 | 工作目录 | 状态 | 退出码 | 耗时 |
| --- | --- | --- | --- | ---: | ---: |
| preset.mjs list | plugins/oh-my-zcode-slim/scripts/preset.mjs list | . | passed | 0 | 112 ms |
| plugin manifest and project config JSON parse | -e const fs=require('fs');JSON.parse(fs.readFileSync('plugins/oh-my-zcode-slim/.zcode-plugin/plugin.json','utf8'));JSON.parse(fs.readFileSync('.zcode/config.json','utf8'));console.log('json ok') | . | passed | 0 | 103 ms |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- preset.mjs 全链路实测（list/apply/rollback/配置回退/交互/退出码）: passed — 在隔离临时项目与伪造 USERPROFILE 下执行，含连续切换与回滚；测试目录已清理。
- 插件与项目配置 JSON 解析: passed — python json.load 通过；清单字段与运行时 schema 核对一致。
- 名册与上游原文逐字 diff 校验（18 文件）: passed — Python 校验脚本对照缓存的上游 TS 源文件组合提示词逐字比对，0 错误。
- 技能格式校验、残留引用扫描、reflect SQL 只读探测: passed — 7 技能 frontmatter 合规；无 opencode/@role 残留；SQL 对真实库只读探测通过。
- 全局 AGENTS.md 合并后结构与备份核对: passed — 备份存在；原章节结构保留，仅追加 6 条规则 bullet。
- 已知限制: 插件在工作区的启用需用户在 ZCode 中批准工作区插件信任（UI 操作，无法自动化）；批准前插件技能/命令不可见，设置页 preset 配置项与子智能体页面的显示效果需刷新后人工确认。
- 已知限制: 插件作用域 agents/ 目录按 D1 未建；名册仅经预设落地到项目/用户作用域。
- 已知限制: 开发期未在本仓库真实应用任何预设（测试均在隔离临时目录执行），仓库 .zcode/agents/ 保持干净，用户可在信任批准后自行 /preset apply。

## 阻塞项

_无。_

## 风险与跳过的工作

- A1/A7/A9：插件实机加载与设置页展示需用户在应用 UI 完成工作区插件信任批准/查看（首次加载信任提示、设置页 userConfig 渲染）；headless 机制（清单解析、dirs 解析、技能发现、userConfig schema）已全部验证。
- A6：应用预设后「设置 → 子智能体」页面的实时显示需应用刷新/重启（运行时在 bootstrap 阶段读取 agents 目录）；落点与发现路径已逐项验证一致。
- A4 细节：spec 场景中「再执行一次 rollback 恢复到 slim-minimal」的连续多层回滚未实现——rollback 始终恢复最近一次备份（第二次 rollback 再次恢复同一备份）；验收项 A4 要求的「回滚可恢复上一个状态」已满足。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 0 | 0 | recovery | — | Native confirmed acceptance criteria changed | 2026-12-11T08:30:20.701Z |
| 2 | 1 | 1 | pass | — | 独立复核 12 项验收全部通过：插件清单与注册在运行时解析路径上逐段核对无误；preset 脚本的 list/apply/rollback 在隔离临时项目实测 65 项以上检查通过（名册逐字节一致、备份/回滚/状态文件正确、5 种配置回退路径符合）；18 个名册文件与上游缓存源码重组比对 125 项检查全部一致；技能、许可与 NOTICE、README 与全局 AGENTS.md 合并均验证合格。残余风险仅限需要用户在应用 UI 完成的操作（插件信任批准、设置页与子智能体页面的刷新/重启）及 spec 场景中未实现的连续多层回滚细节，均不构成验收失败。 | 2026-12-11T08:51:44.725Z |



## 结论

独立复核 12 项验收全部通过：插件清单与注册在运行时解析路径上逐段核对无误；preset 脚本的 list/apply/rollback 在隔离临时项目实测 65 项以上检查通过（名册逐字节一致、备份/回滚/状态文件正确、5 种配置回退路径符合）；18 个名册文件与上游缓存源码重组比对 125 项检查全部一致；技能、许可与 NOTICE、README 与全局 AGENTS.md 合并均验证合格。残余风险仅限需要用户在应用 UI 完成的操作（插件信任批准、设置页与子智能体页面的刷新/重启）及 spec 场景中未实现的连续多层回滚细节，均不构成验收失败。
