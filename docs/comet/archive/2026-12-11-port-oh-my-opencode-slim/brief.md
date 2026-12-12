# 目标

把上游开源项目 oh-my-opencode-slim（MIT 许可的 OpenCode 编排插件，https://github.com/alvinunreal/oh-my-opencode-slim，master@852afb4）以 ZCode 插件形式移植到本仓库，交付两部分：

1. ZCode 插件 `oh-my-zcode-slim`（D9：以 oh-my-zcode-slim 为名构建）：专家子智能体名册（explorer / oracle / designer / fixer / observer / council / councillor，另保留 ZCode 版 librarian）的完整提示词与配置、6 个核心编排技能、`/preset` 命令；附带高可读性 README，声明上游开源项目权利并集成 MIT 许可（NOTICE + LICENSE）。
2. 子智能体预设方案系统：插件内置多个命名预设包（名册 + 每角色模型/思考等级映射），支持列出、应用、切换、备份与回滚，切换入口为 `/preset` 命令 + 内置技能 + 插件设置页 `preset` 配置项；切换结果直接体现在 ZCode 应用「设置 → 子智能体」页面（截图红圈所在页面）的项目/用户作用域标签下。

红圈位置是应用内置的作用域切换条（本机/用户/项目），插件无法在该位置注入新控件；预设切换动作由上述入口承担，切换后的名册在该页面可见（Q1 结论：命令+技能+插件设置项）。

# 范围

## 目录结构

### 新建

```
plugins/oh-my-zcode-slim/
├─ .zcode-plugin/plugin.json        — 插件清单（name=oh-my-zcode-slim，skills、commands、userConfig.preset）
├─ README.md                        — 高可读性文档：安装启用、名册、预设用法、上游致谢与许可
├─ LICENSE                          — MIT 许可全文（保留上游版权与许可声明）
├─ NOTICE.md                        — 上游权利声明：衍生自 alvinunreal/oh-my-opencode-slim（MIT）及出处
├─ reference/orchestrator-prompt.md — 上游编排策略提示词参考（全局 AGENTS.md 同步的依据）
├─ presets/                         — 预设包（每包含 agents/*.md 名册文件）
│  ├─ slim-default/agents/*.md      — 默认名册，沿用本机现有模型映射
│  ├─ slim-minimal/agents/*.md      — 精简名册（explorer + fixer）
│  └─ slim-economy/agents/*.md      — 经济名册（全部轻量模型）
├─ skills/                          — 移植技能：step-back、verification-planning、reflect、simplify、deanchor、deepwork
│  └─ preset/SKILL.md               — 预设交互切换技能（ZCode 新增，Q1）
├─ commands/preset.md               — /preset 命令（list/apply/rollback）
└─ scripts/preset.mjs               — 预设应用、备份、回滚脚本
```

### 修改

- `.zcode/config.json` — 注册 `plugins.dirs` 指向 `plugins/oh-my-zcode-slim`
- `C:\Users\akers\.zcode\AGENTS.md`（工作区外全局文件）— 并入上游新增编排规则（Q4 结论：同步更新，修改前备份）

### 删除

无

### 明确不建

- 插件 `agents/` 目录（插件作用域名册）— 当前构建中插件代理的加载行为在文档与运行时代码之间不一致（文档称"仅记录不执行"，运行时注册器存在）；v1 一律经预设落地到项目/用户作用域，验证充分后再评估。
- 对 ZCode 应用本体及内置「设置 → 子智能体」页面的任何修改 — 应用 UI 不可扩展，红圈处无法注入控件。
- 对 `~/.zcode/v2/agents-state.json` 的读写 — 属应用管理的状态，不代管。
- 移植 codemap、clonedeps、worktrees、ai-estimates、oh-my-opencode-slim 技能（Q3 结论：只移植核心 6 个）。

## Source coverage

覆盖边界：上游仓库中与编排核心直接相关的部分（agents 提示词/描述/权限、config 预设、preset 命令、6 个核心 skills、LICENSE）、用户截图（红圈诉求）及用户补充需求（命名、README、上游权利声明）。范围外（背景，不逐条登记）：companion、marketplace、multiplexer、evals、interview、ACP、TUI、scripts 开发工具、.github 及未选技能。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：`src/agents/orchestrator.ts` buildOrchestratorPrompt | complete | 编排策略提示词（角色/工作流/沟通三节） | specs/plugin-port/spec.md | A5、A11 | covered | 当前有效需求 |
| S2：`src/agents/role-prompts.ts` | complete | 五个专家提示词 + 任务拒绝指令 + 文件操作规则 | specs/plugin-port/spec.md | A5 | covered | 当前有效需求 |
| S3：`src/agents/role-descriptions.ts` | complete | 分派指导描述 | specs/plugin-port/spec.md | A5 | covered | 当前有效需求 |
| S4：`src/agents/permissions.ts` | complete | 只读/合成-only 工具映射 → ZCode frontmatter tools 白名单 | specs/plugin-port/spec.md | A5 | covered | 经 D2 适配 |
| S5：`src/agents/council.ts` + `councillor.ts` | complete | council 报告格式（三节）与 councillor 席位提示词 | specs/plugin-port/spec.md | A5 | covered | 当前有效需求 |
| S6：`src/config/constants.ts` 别名与禁用名单 | complete | librarian→explorer 合并；observer 默认禁用 | specs/plugin-port/spec.md | A5 | covered | 经 D2 调整（保留 librarian 车道） |
| S7：`docs/presets/preset-switching.md`、`src/v2/preset-command.ts`、`src/config/presets.ts`、`src/cli/providers.ts` | complete | 预设结构（命名、extends、每角色模型映射）与切换动作 | specs/agent-presets/spec.md | A1-A4、A6、A9、A10 | covered | 当前有效需求 |
| S8：`src/skills/`（step-back、verification-planning、reflect、simplify、deanchor、deepwork 六个 SKILL.md） | complete | 移植技能集合（Q3 结论：核心 6 个） | specs/plugin-port/spec.md | A7 | covered | 当前有效需求 |
| S9：`LICENSE` | complete | MIT 版权与许可声明保留 | specs/plugin-port/spec.md | A8 | covered | 合规要求 |
| S10：用户截图（红圈） | complete | 预设切换落在「设置 → 子智能体」页面的位置诉求；红圈为应用内置作用域条，不可扩展 | specs/agent-presets/spec.md | A6 | covered | 经 Q1 落地方式调整 |
| S11：用户补充需求（2026-12-11） | complete | 插件以 oh-my-zcode-slim 命名构建；提供高可读性 README；声明上游权利并集成 MIT | specs/plugin-port/spec.md | A8、A12 | covered | 当前有效需求 |

# 非目标

- 在红圈（应用内置设置页）内注入预设切换控件：应用 UI 不可扩展。
- 移植 companion 桌面应用、marketplace 子系统、multiplexer 面板、evals/变异测试、interview 仪表盘、ACP 外部代理、TUI：均为独立包或开发工具。
- 修改或禁用 ZCode 内置子智能体（general-purpose、Explore）。
- 移植上游 CLI 的 install/doctor 流程（ZCode 以插件清单 + 目录注册替代）。
- 移植其余 5 个技能（codemap、clonedeps、worktrees、ai-estimates、oh-my-opencode-slim）。
- 发布到公共插件市场或 npm。

# 验收示例

- A1：`plugins/oh-my-zcode-slim/.zcode-plugin/plugin.json` 字段合法（name 匹配插件命名正则），插件能被 ZCode 加载；`.zcode/config.json` 的 `plugins.dirs` 注册生效。
- A2：`/preset list` 列出 slim-default、slim-minimal、slim-economy 三个预设及各自角色与模型映射。
- A3：`/preset apply slim-minimal` 后，目标作用域 agents 目录只含 explorer.md 与 fixer.md，frontmatter（name/description/model/thoughtLevel/tools）与预设文件一致；应用前已有文件被备份且可恢复。
- A4：依次应用 slim-economy 再 slim-default 后，名册与模型映射随之切换，每次切换生成备份；回滚动作可恢复到上一个状态。
- A5：名册代理文件与上游对齐：explorer/oracle/observer 只读工具集、council 无工具纯合成、fixer/designer 可写、全部含任务拒绝指令；description 与上游 role-descriptions 一致；librarian 为 ZCode 扩展车道。
- A6：应用预设后，ZCode「设置 → 子智能体」页面在对应作用域（项目/用户）下显示该预设的名册与模型（即红圈区域所在页面可见切换结果）。
- A7：6 个移植技能（step-back、verification-planning、reflect、simplify、deanchor、deepwork）均能被技能机制加载。
- A8：插件 `LICENSE` 为 MIT 许可全文并保留上游版权与许可声明；`NOTICE.md` 声明本插件衍生自 alvinunreal/oh-my-opencode-slim（MIT License）并附上游仓库出处；README 含上游致谢与许可章节。
- A9：插件清单声明 `userConfig.preset`（string，默认 slim-default，含 title/description），插件设置页可展示并持久化该配置项（非 sensitive）。
- A10：不带参数执行 `/preset` 时优先使用插件设置项配置的预设值；该值缺失或不可解析时交互询问目标预设。
- A11：全局 `C:\Users\akers\.zcode\AGENTS.md` 并入上游新增编排规则（user_request 原样传递、修复复用同一子代理、总结不等于证据、最少回复、上下文重的文档交给当前持有者），原有结构与 ZCode 适配内容保留，修改前有备份。
- A12：插件以 oh-my-zcode-slim 为名构建（目录名、清单 name、plugins.dirs 注册三者一致）；`README.md` 高可读，覆盖安装与启用、名册与预设说明、`/preset` 用法、技能清单、上游致谢与 MIT 许可章节。

# 决策

- D1：插件作用域 `agents/` 目录不建，名册一律经预设落地到项目/用户作用域。
- D2：保留 librarian 车道（ZCode 扩展；上游已并入 explorer，但本机全局编排策略仍引用 librarian）。
- D3：预设包模型映射沿用本机现有用户级名册的模型分配（deepseek-v4-pro / deepseek-flash / kimi-k3.1-pro），另设全轻量经济包与精简包。
- D4（Q1）：红圈无法注入控件；切换入口 = `/preset` 命令 + 内置技能 + 插件设置页 `preset` 配置项，切换结果在子智能体页面可见。
- D5：预设应用前对目标目录做备份，覆盖写前确认，提供回滚。
- D6（Q2）：`/preset apply` 支持 `--project`/`--user` 落点，默认项目作用域 `.zcode/agents/`。
- D7（Q3）：移植核心 6 个技能：step-back、verification-planning、reflect、simplify、deanchor、deepwork。
- D8（Q4）：同步更新全局 `C:\Users\akers\.zcode\AGENTS.md`，并入上游新增编排规则，保留 ZCode 适配内容，修改前备份。
- D9（补充需求）：插件以 `oh-my-zcode-slim` 为名构建；附 README.md、NOTICE.md 与 LICENSE，声明上游开源项目权利并集成 MIT 许可。
