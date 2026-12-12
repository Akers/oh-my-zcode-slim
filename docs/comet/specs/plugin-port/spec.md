# 能力规格：oh-my-zcode-slim 插件移植（plugin-port）

本规格定义 ZCode 插件 `oh-my-zcode-slim` 的组成、名册内容契约、技能、命令与开源合规，内容来源为上游仓库（alvinunreal/oh-my-opencode-slim，master@852afb4，MIT）。

## 插件组成与清单

插件以 `oh-my-zcode-slim` 为名构建（D9），位于 `plugins/oh-my-zcode-slim/`，目录名与清单 `name` 一致，`name` 满足 ZCode 插件命名正则 `^[a-z0-9][a-z0-9._-]{0,127}$`。

- `.zcode-plugin/plugin.json` 声明：`name: oh-my-zcode-slim`、`version: 0.1.0`、`description`（编排插件移植，衍生自 oh-my-opencode-slim）、`author`、`license: MIT`、`skills: skills`、`commands: commands`、`userConfig.preset`。
- `presets/`：三个预设包（见 agent-presets 规格）。
- `skills/`：step-back、verification-planning、reflect、simplify、deanchor、deepwork 六个技能目录，各含 SKILL.md；另有 preset 交互技能。
- `commands/preset.md`：/preset 命令入口。
- `scripts/preset.mjs`：预设操作脚本（见 agent-presets 规格）。
- `reference/orchestrator-prompt.md`：上游编排策略提示词参考（全局 AGENTS.md 同步的依据）。
- `README.md`：高可读性文档（A12）。
- `NOTICE.md`：上游权利声明（A8）。
- `LICENSE`：MIT 许可全文（A8）。
- 不建插件 `agents/` 目录（D1）。

**Scenario: 插件清单合法可加载（验收：A1）**

- GIVEN 仓库包含 `plugins/oh-my-zcode-slim/.zcode-plugin/plugin.json`，`name` 匹配插件命名正则，目录名与 name 一致
- AND `.zcode/config.json` 的 `plugins.dirs` 包含指向该插件目录的条目
- WHEN ZCode 加载插件
- THEN 插件被识别，其 skills、commands、userConfig 组件可见，无清单解析错误

**Scenario: 以 oh-my-zcode-slim 命名构建且 README 高可读（验收：A12）**

- GIVEN 插件目录名、清单 `name`、`.zcode/config.json` 注册路径三者均为 `oh-my-zcode-slim`
- AND `README.md` 存在
- WHEN 阅读 README
- THEN 文档清晰覆盖：项目简介与上游来源、安装与启用方式、名册说明（各角色职责与模型）、预设系统说明与 `/preset` 用法（list/apply/rollback、--project/--user）、技能清单、上游致谢与 MIT 许可章节；无占位内容

## 名册内容契约

名册由 8 个角色组成，每个角色是一个 ZCode 子智能体定义文件（`<role>.md`）：YAML frontmatter 包含 `name`、`description`、`model`、`thoughtLevel`、`color`、`tools`、`injectAgentsMd`，正文为 system prompt。内容与上游对齐（S1-S6），并按 ZCode 约定适配。

| 角色 | 上游来源 | 工具白名单（ZCode） | 备注 |
| --- | --- | --- | --- |
| explorer | EXPLORER_PROMPT + role-descriptions | Read、Grep、Glob、WebFetch、WebSearch、Bash | 只读车道；提示词含 READ-ONLY 文件操作规则 |
| oracle | ORACLE_PROMPT + role-descriptions | Read、Grep、Glob、Bash | 只读顾问 |
| designer | DESIGNER_PROMPT + role-descriptions | Read、Edit、Write、Bash | 可写 UI 专家 |
| fixer | FIXER_PROMPT + role-descriptions | Read、Edit、Write、Bash | 可写实现专家 |
| observer | OBSERVER_PROMPT + role-descriptions | Read | 只读视觉分析 |
| council | COUNCIL_AGENT_PROMPT | （无 tools 字段） | 纯合成，无工具 |
| councillor | COUNCILLOR_PROMPT | Read、Bash | 只读席位 |
| librarian | explorer 车道的外部研究变体（ZCode 扩展，D2） | Read、WebFetch、WebSearch、Bash | 上游已并入 explorer，本机策略仍引用 |

- 所有角色提示词末尾附上游任务拒绝指令：`If a task is outside your role, do not attempt partial work. Return a brief reason to the orchestrator.`
- `description` 与上游 SPECIALIST_DESCRIPTIONS 一致；librarian 使用本机现有全局 AGENTS.md 中 librarian 车道的描述。
- council 的提示词含三节报告格式（Council Response / Per-Councillor Details / Council Summary）与压缩例外条款。
- `injectAgentsMd: true` 用于 explorer/oracle/designer/fixer/observer/librarian；council/councillor 不注入。
- 工具用法不在提示词中重复（上游约束：工具用法只写在工具描述里）。
- 各角色 `model`/`thoughtLevel` 取值由预设包决定（见 agent-presets 规格）。

**Scenario: 名册文件与上游对齐（验收：A5）**

- GIVEN 任一名册文件（如 explorer.md）
- WHEN 将其内容与上游对应提示词逐节对照
- THEN 角色定义、只读/可写边界、任务拒绝指令、description 均与上游一致；council 无 tools 白名单；observer 仅 Read；librarian 为本机扩展且提示词以外部研究为主

## 技能移植契约

六个技能各自位于 `skills/<name>/SKILL.md`，frontmatter 含 `name`（kebab-case，与目录一致）与 `description`。正文为上游 SKILL.md 的移植：保留工作流步骤、门禁与检查点；将 opencode 专有引用（`.opencode`、opencode 配置路径、上游命令）替换为 ZCode 等价物（`.zcode`、Skill 工具、ZCode 命令）；行为不变。

- step-back：退一步重新评估雪球式补丁。
- verification-planning：非平凡实现前的证据设计。
- reflect：把重复摩擦转化为可复用改进。
- simplify：行为保持的可读性/复杂度消减。
- deanchor：不照抄示例地推导需求。
- deepwork：带评审门禁的多轮重活工作流。

preset 交互技能（`skills/preset/SKILL.md`）：引导用户查看预设列表、选择目标预设与落点作用域，再调用 preset.mjs 应用（见 agent-presets 规格）。

**Scenario: 六个技能可加载（验收：A7）**

- GIVEN 插件已启用
- WHEN 用户分别以 /step-back、/verification-planning、/reflect、/simplify、/deanchor、/deepwork 调用技能
- THEN 每个技能均能被加载并按 SKILL.md 内容执行

## 命令契约

`commands/preset.md` 的 frontmatter 含 `description` 与 `argument-hint`；正文指引 Agent 调用 `scripts/preset.mjs` 执行用户指定的子命令（list/apply/rollback），并说明 `--project`/`--user` 落点参数与默认行为（见 agent-presets 规格）。

## userConfig 契约

`userConfig.preset`：`type: string`、`title` 与 `description` 完整、`default: slim-default`、`required: false`、非 sensitive（可编辑并持久化）。

**Scenario: 插件设置项可展示并持久化（验收：A9）**

- GIVEN 插件已启用
- WHEN 打开 ZCode 插件设置页查看该插件配置
- THEN 存在 preset 配置项，类型为 string，默认值 slim-default，可编辑并保存

## 开源合规契约

**Scenario: 保留上游 MIT 并声明权利（验收：A8）**

- GIVEN `plugins/oh-my-zcode-slim/LICENSE` 与 `plugins/oh-my-zcode-slim/NOTICE.md` 存在
- THEN LICENSE 为 MIT 许可全文并保留上游版权与许可声明；NOTICE.md 声明本插件衍生自 alvinunreal/oh-my-opencode-slim（MIT License，Copyright (c) 2025），附上游仓库链接，并说明本移植保留上游版权声明；README 含上游致谢与许可章节

## 全局编排策略同步

Q4 结论：把上游当前编排提示词相对本机全局 AGENTS.md 新增的规则并入 `C:\Users\akers\.zcode\AGENTS.md`：

1. 上下文重的文档（changelog、PR 文案）保留给当前持有者或同一专家会话，fixer 只做机械文档修改。
2. 用户指定给专家的请求以 `<user_request>` 原样传递，不总结、不改序、不软化；调用方的补充说明单独标注；冲突必须指出。
3. 子代理的总结是声明而非证据：核对产物是否缺范围或多改动；修复复用同一子代理，不开新车道。
4. 最少回复：不客套、不奉承、不复述、不例行播报、不回显任务清单、不复述通知；委派简报除外。
5. 仅当答案能解锁下一步时才提问；外部人工步骤给出具体操作说明后提问并结束回合。
6. 可逆决策尽快做出，优先可工作的结果。

合并时保留本机 AGENTS.md 现有结构与 ZCode 适配内容（名册表、分派纪律、议会流程、设计交接），只在对应章节并入上述缺失规则，修改前备份原文件。

**Scenario: 全局 AGENTS.md 同步上游规则（验收：A11）**

- GIVEN 修改前已备份 `C:\Users\akers\.zcode\AGENTS.md`
- WHEN 打开修改后的文件
- THEN 上述 1-6 条规则出现在相应章节，原有名册表、分派纪律、议会流程与设计交接章节结构保持不变
