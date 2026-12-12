# oh-my-zcode-slim

ZCode 编排插件 —— 上游 [oh-my-opencode-slim](https://github.com/alvinunreal/oh-my-opencode-slim)（MIT License）的 ZCode 移植版。它把上游的专家子智能体名册、编排技能与预设方案体系带进 ZCode：一份插件，装好即用，随时切换整支「子智能体战队」。

## 特性

- **专家名册**：8 个专家子智能体（explorer / oracle / designer / fixer / observer / council / councillor / librarian），提示词、职责描述、只读/可写边界与上游逐字对齐。
- **预设方案**：`slim-default`（默认）、`slim-minimal`（精简）、`slim-economy`（经济）三套名册方案，一键列出、应用、切换、回滚。
- **多种切换入口**：`/preset` 命令、`preset` 技能、插件设置页 `preset` 配置项。
- **核心编排技能**：step-back、verification-planning、reflect、simplify、deanchor、deepwork。

## 安装与启用

本插件随仓库分发（`plugins/oh-my-zcode-slim/`），在项目 `.zcode/config.json` 中注册：

```json
{
  "plugins": { "dirs": ["plugins/oh-my-zcode-slim"] }
}
```

首次加载时，ZCode 会弹出**工作区插件信任确认**，批准后插件生效（若未看到提示，在「设置 → 插件」中检查并信任该插件）。

启用后应用一套名册：

```
/preset apply slim-default
```

## 名册

| 角色 | 职责 | 工具边界 | 默认模型（slim-default） |
| --- | --- | --- | --- |
| explorer | 代码库快速侦察、并行搜索 | 只读 + Web | deepseek/deepseek-flash |
| oracle | 架构、疑难调试、评审顾问 | 只读 | deepseek/deepseek-v4-pro |
| designer | UI/UX 设计与实现 | 可写 | kimi/kimi-k3.1-pro |
| fixer | 有界规格的机械实现 | 可写 | deepseek/deepseek-flash |
| observer | 图片/PDF/图表视觉分析 | 仅 Read | deepseek/deepseek-flash |
| council | 多模型共识合成（无工具） | 无工具 | deepseek/deepseek-v4-pro |
| councillor | 议会独立席位 | 只读 | deepseek/deepseek-v4-pro |
| librarian | 外部文档与库调研（ZCode 扩展） | 只读 + Web | deepseek/deepseek-flash |

## 预设方案

| 预设 | 内容 | 用途 |
| --- | --- | --- |
| slim-default | 全部 8 角色，模型分配同上表 | 默认，日常编排 |
| slim-minimal | 仅 explorer + fixer | 轻量仓库、快速任务 |
| slim-economy | 全部 8 角色，统一 deepseek/deepseek-flash | 省预算 |

### 使用

```
/preset list                          # 列出全部预设与模型映射
/preset apply slim-minimal            # 应用到当前项目（默认落点）
/preset apply slim-default --user     # 应用到用户级（全局所有项目）
/preset rollback                      # 回滚到上一次备份
```

- **落点**：默认写入当前项目 `.zcode/agents/`（随仓库走）；`--user` 写入 `~/.zcode/agents/`（全局）。
- **安全**：应用前自动把目标目录现有文件备份到 `.zcode/presets-backup/<时间戳>/`；只替换预设管理的名册文件，其他文件不动；`rollback` 一键恢复。
- **插件设置项**：在插件设置页可配置 `preset`（默认 `slim-default`）；执行不带名称的 `/preset apply` 时优先使用该配置值。
- **在哪里看结果**：ZCode「设置 → 子智能体」页面，切到对应作用域标签（项目 / 用户）即可看到切换后的名册与模型。

## 技能

| 技能 | 用途 |
| --- | --- |
| step-back | 退一步重新评估雪球式补丁 |
| verification-planning | 非平凡实现前先设计验证证据 |
| reflect | 把重复摩擦沉淀为可复用改进 |
| simplify | 行为保持的可读性/复杂度消减 |
| deanchor | 不照抄示例地推导需求 |
| deepwork | 带评审门禁的多轮重活工作流 |
| preset | 交互式切换本插件的预设方案 |

## 上游致谢与许可

本插件衍生自 [alvinunreal/oh-my-opencode-slim](https://github.com/alvinunreal/oh-my-opencode-slim)（MIT License，Copyright (c) 2025）。专家提示词、职责描述、预设体系与技能文本保留自上游，版权与许可声明完整保留于本目录的 [LICENSE](LICENSE)，衍生与出处说明见 [NOTICE.md](NOTICE.md)。
