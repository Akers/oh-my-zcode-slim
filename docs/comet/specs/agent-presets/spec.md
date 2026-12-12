# 能力规格：子智能体预设方案（agent-presets）

本规格定义插件内置的预设包、切换入口与切换行为。预设 = 命名的一组名册文件（`agents/*.md`）+ 每角色模型/思考等级映射。切换结果体现在 ZCode「设置 → 子智能体」页面的项目/用户作用域标签下（截图红圈所在页面；红圈本身为应用内置作用域条，不可注入控件，D4/Q1）。

## 预设包

插件 `presets/<name>/agents/<role>.md` 定义三个预设包，角色文件复用 plugin-port 规格的名册内容契约。`model` 取值为本机已配置的 `provider/model` 形式：

| 预设 | 角色 | 模型 | thoughtLevel |
| --- | --- | --- | --- |
| slim-default | explorer、fixer、observer、librarian | deepseek/deepseek-flash | max |
| slim-default | oracle、council、councillor | deepseek/deepseek-v4-pro | max |
| slim-default | designer | kimi/kimi-k3.1-pro | max |
| slim-minimal | explorer、fixer | deepseek/deepseek-flash | max |
| slim-economy | 全部 8 角色 | deepseek/deepseek-flash | max |

（thoughtLevel 取值与本机现有用户级名册一致，D3。）

## 切换入口

- `/preset` 命令（commands/preset.md + scripts/preset.mjs）为核心入口；技能 `skills/preset/SKILL.md` 提供交互式选择流程（列出预设 → 询问目标预设与落点 → 应用）；插件设置页 `preset` 配置项为应用内入口（Q1 结论）。
- 子命令：`list`（列出全部预设及角色/模型）、`apply [<name>] [--project|--user]`、`rollback [--project|--user]`。

## 切换行为

- 落点（D6/Q2）：默认 `--project` → 当前工作目录 `<cwd>/.zcode/agents/`；`--user` → `~/.zcode/agents/`。
- 备份（D5）：apply 前把落点目录现有文件备份到 `<落点同级>/.zcode/presets-backup/<UTC时间戳>/`（project 落点为 `<cwd>/.zcode/presets-backup/`，user 落点为 `~/.zcode/presets-backup/`）。
- 应用：同步名册 = 删除落点目录中 name 属于任意预设名册角色集合的旧文件，写入目标预设全部角色文件；不属于名册集合的其他文件保留。落点目录不存在则创建。
- 状态：脚本维护 `<落点同级>/.zcode/presets-state.json`，记录当前预设名、落点作用域与最近一次备份目录。
- 回滚：把最近一次备份目录中的文件恢复到落点目录，删除当前由预设写入的文件，并更新状态文件。
- 失败处理：备份完成前不删除任何文件；写入失败时保留备份与状态，报错退出；脚本幂等可重跑。
- 不带预设名执行 `apply`：优先读取插件设置项 `userConfig.preset` 的值；该值缺失、非法（非已定义预设名）或存储位置不可解析时，交互询问目标预设（Q1/A10）。
- 用户配置落点与备份不受预设内容影响；`list` 只读，不修改任何文件。

**Scenario: list 列出全部预设（验收：A2）**

- GIVEN 插件已启用
- WHEN 执行 `/preset list`
- THEN 输出包含 slim-default、slim-minimal、slim-economy 三个预设，各自列出全部角色及每角色 model/thoughtLevel

**Scenario: apply 应用到空目录（验收：A3）**

- GIVEN 当前项目没有 `.zcode/agents/` 目录（或其中无任何名册角色文件）
- WHEN 执行 `/preset apply slim-minimal`（默认 --project）
- THEN `<cwd>/.zcode/agents/` 下恰有 explorer.md 与 fixer.md，frontmatter 的 name/description/model/thoughtLevel/tools 与 slim-minimal 预设文件一致；执行前目录中已有文件（若有）被备份到 `<cwd>/.zcode/presets-backup/<时间戳>/` 且内容可恢复；`.zcode/presets-state.json` 记录当前预设为 slim-minimal

**Scenario: 连续切换与回滚（验收：A4）**

- GIVEN 已按上一场景应用 slim-minimal
- WHEN 依次执行 `/preset apply slim-economy`、`/preset apply slim-default`
- THEN 每次执行后落点目录名册与对应预设一致，每次执行都生成新备份目录；随后执行 `/preset rollback` 恢复到 slim-economy 状态（文件与状态文件一致），再执行一次 rollback 恢复到 slim-minimal 状态

**Scenario: 子智能体页面可见切换结果（验收：A6）**

- GIVEN 已应用任一预设到某作用域
- WHEN 打开 ZCode「设置 → 子智能体」页面并切换到对应作用域标签（项目或用户）
- THEN 页面列表显示该预设的名册角色、模型与工具数（红圈区域所在页面可见切换结果）

**Scenario: 无参数 apply 读取插件设置项（验收：A10）**

- GIVEN 插件设置项 preset 已设为某一合法预设名且存储位置可解析
- WHEN 执行 `/preset apply`（不带预设名）
- THEN 应用该配置值对应的预设；若配置值缺失、非法或不可解析，则交互询问目标预设并应用所选预设
