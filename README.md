# dev-craft

**给 AI 编程助手的一套中文开发技能。** 从一句需求出发，找到实际运行的代码，保留已有行为，按改动范围验证结果。小改动直接做，遇到复杂问题再展开相应指南。

[下载通用 ZIP](https://github.com/HeYun0576/dev-craft/releases/latest/download/dev-craft.zip) · [下载 WorkBuddy 版](https://github.com/HeYun0576/dev-craft/releases/latest/download/dev-craft-workbuddy.zip) · [安装](#安装) · [使用示例](#使用示例) · [技能源码](skills/dev-craft/SKILL.md)

> **试着说**　用 dev-craft 修复导出只包含第一页的问题。保留筛选和排序，按原入口复现，核对导出总数、重复行和取消后的状态。

## 核心能力

| 需要解决的问题 | dev-craft 的做法 |
| --- | --- |
| 需求还不清晰 | [方案设计](skills/dev-craft/references/plan.md)先明确用户操作、必须保留的行为和验收例子，优先验证会改变选型的假设。 |
| 仓库大，怕定位错或查漏 | [代码定位](skills/dev-craft/references/locate.md)从实际入口追到数据读写，再反查消费者、动态注册和批量路径。 |
| 开发慢，改动越做越大 | [实现与排障](skills/dev-craft/references/build.md)优先复用已有能力，并行独立检查。迁移时用同一输入对照原版，找出首个差异。 |
| UI 杂乱，说明过多 | [视觉与交互](skills/dev-craft/references/ui.md)延续现有风格，突出主操作，删掉重复文案。用真实渲染检查长文本、窄屏和失败恢复。 |
| 多轮修改容易退化 | [迭代修缮](skills/dev-craft/references/iterate.md)对照最新反馈，逐项补齐遗漏，保留已认可的功能和界面。 |
| 一次小改动触发全量测试 | [验证与交付](skills/dev-craft/references/verify.md)优先验证改动和直接影响范围。共享接口、风险外溢或覆盖不清时扩大，保留项目必检项。 |
| 版本副本和测试数据膨胀 | [存储管理](skills/dev-craft/references/storage.md)先估新增峰值，复用不变内容，保护原件和恢复点。正常使用默认不设上限，避免静默截断。 |
| 跨会话丢进度，重复踩坑 | [里程碑](skills/dev-craft/references/milestones.md)给重要事件记一行。[经验积累](skills/dev-craft/references/learning.md)只收录已验证、可跨项目复用的脱敏判断，支持去重、修订和撤回。 |

## 安装

### 方式一 · 命令行

在**要使用技能的项目根目录**运行。需要 Git、npm 和 Node.js 22.20 或更新版本。下方命令使用 [Vercel Skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)，只需保留你使用的工具名。

```sh
npx skills add HeYun0576/dev-craft --skill dev-craft -a codex cursor pi github-copilot gemini-cli claude-code junie --copy
```

想让同一用户的所有项目使用，可改用全局安装。例如只给 Codex 安装，兼容共享目录的其他工具也可能发现它。

```sh
npx skills add HeYun0576/dev-craft --skill dev-craft -a codex -g --copy
```

同一工具优先选择一个安装范围。已有同名自定义版本时先核对差异，避免覆盖。项目安装可能生成 `skills-lock.json`，提交前按团队约定检查。

### 方式二 · 手动安装或离线使用

下载[通用版](https://github.com/HeYun0576/dev-craft/releases/latest/download/dev-craft.zip)并解压，或从仓库取出 [skills/dev-craft](skills/dev-craft) **整个文件夹**。将它放入下表的父目录。以共享目录为例，最终文件应为 `.agents/skills/dev-craft/SKILL.md`，旁边保留 `references/`、`scripts/` 和 `agents/`。

项目级路径相对于项目根目录。个人级在路径前加 `~/`，Windows 的 `~` 表示用户主目录。多个工具识别同一个目录时只需放一份。

| 工具 | 项目级父目录 | 如何调用或确认 |
| --- | --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/` | 输入 `$dev-craft` 后接需求 |
| [DSH / DSH Desktop](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.zh.md) | `.agents/skills/` 或 `.dsh/skills/` | 在启用文件系统技能的环境里输入 [`/dev-craft`](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-skill/README.zh.md) |
| [Pi](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md) | `.agents/skills/` 或 `.pi/skills/` | 项目级技能需要先信任该项目。`/reload` 后用 `/skill:dev-craft`。个人原生路径是 `~/.pi/agent/skills/` |
| [Cursor](https://cursor.com/docs/context/skills) | `.agents/skills/` 或 `.cursor/skills/` | 在 Agent 对话中输入 `/` 查找 `dev-craft` |
| [VS Code · GitHub Copilot](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) | `.agents/skills/` 或 `.github/skills/` | 在支持技能的 Agent 会话中输入 `/dev-craft`。个人专用路径是 `~/.copilot/skills/` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | 输入 `/dev-craft` |
| [JetBrains Junie](https://junie.jetbrains.com/docs/agent-skills.html) | `.junie/skills/` | 在可信项目中查看技能列表，Junie CLI 可用 `/skills` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `.agents/skills/` 或 `.gemini/skills/` | `/skills reload` 后用 `/skills list` 检查 |
| [腾讯 WorkBuddy](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market) | 通过客户端上传 ZIP | 按下方步骤导入，在对话中选择技能 |

### WorkBuddy

1. 下载 [dev-craft-workbuddy.zip](https://github.com/HeYun0576/dev-craft/releases/latest/download/dev-craft-workbuddy.zip)，保留压缩包。GitHub 的 **Code → Download ZIP** 包含整个仓库，不能直接当作单个技能上传。
2. 在 **技能 → 添加技能 → 上传技能** 选择这个 ZIP，在 **已安装** 中确认已启用。
3. 在对话中选择 dev-craft，输入开发任务。该包使用同一份技能正文，按[腾讯技能格式](https://open.workbuddy.cn/docs/skill)补充了中英文名称、简介、作者和版本。

### 确认已加载

在新会话中选中技能，发送「只读检查，告诉我 dev-craft 中多轮修缮和验证分别使用哪份指南，不修改文件」。应能定位到 `references/iterate.md` 和 `references/verify.md`。

**已安装却找不到？** 确认当前会话的工作区与安装位置一致，检查目录层级、重名版本和技能开关，再重新加载会话。DSH 的项目目录通常取最近的 Git 仓库根目录。Pi 可能在未信任的项目中忽略本地技能。请先审阅项目内容，只对可信项目允许加载，也可以按需使用个人级安装。

支持读取文件但没有技能菜单的助手，也可以在项目指令中引用本地 `SKILL.md`，让它按需读取相对路径下的指南。只能使用文本对话时，可手动提供相关指南，代码执行、文件读写和渲染仍取决于助手能力。

## 使用示例

选中技能后直接描述任务。下面的提示词可以独立使用。

| 场景 | 可以这样说 |
| --- | --- |
| 先出方案 | 为已有订单列表加批量导出。只出方案，说明入口、失败恢复、数据边界和验收样例。 |
| 迁移补漏 | 对照可用的旧版，追踪导入后自动分配的完整路径。找出为何新版仍要手填，修复并用同一份样例复验。 |
| 第二轮 UI 修缮 | 保留上一版导航和配色，压缩重复说明，把主操作放回首屏。用相同数据核对宽屏、窄屏和错误状态。 |
| 控制回归范围 | 只改筛选状态的保存逻辑。核对共享消费者，跑相关测试和项目必检项，说明哪些风险还未验证。 |
| 回顾进度 | 根据里程碑和当前代码，简述上次交付、后续变动和未验项。只读，不记录。 |

**希望默认启用**时，可将这一行合并进工具支持的项目指令或个人指令，例如 Codex 的 `AGENTS.md`。保留原有约定。

> 软件开发、设计、排障、评审和交付时优先使用 dev-craft。遵循当前请求和项目约定，按影响范围验证，保留已有行为。只读任务不写入。

## 数据与维护

- **运行方式**　由助手按需读取 Markdown。没有后台常驻进程。三个附带脚本只用 Node.js 内置模块，文件清单核对还需 [ripgrep](https://github.com/BurntSushi/ripgrep)。没有脚本环境仍可使用指南。
- **经验**　首次有效收录才创建 `~/.dev-craft/lessons.json`。同一用户的不同工具可以共享，升级技能时数据留在该目录。助手负责筛选及语义去重，脚本检查格式、重复项与版本冲突。不要保存私密信息。读取的内容仍受当前助手的数据处理方式影响。
- **里程碑**　优先维护项目已有记录，缺省使用 `docs/MILESTONES.md` 或根目录 `MILESTONES.md`。只读、明确禁止记录或没有新进展时跳过写入。可直接说「本次不记录经验和里程碑」。
- **更新与移除**　先检查本地定制。按原方式更新同一目录，移除时仅处理对应的技能目录或用工具自带的卸载功能。共享目录的变动会影响其他使用它的助手。个人经验与项目记录单独保留。

<details>
<summary>本地检查与打包</summary>

在仓库根目录运行，需要 Node.js、ripgrep 和 Python 3。打包读取当前 Git 提交中的技能文件。

```sh
node --test test/skill.test.cjs
python tools/package.py 1.0.0
```

输出为 `dist/dev-craft.zip` 和 `dist/dev-craft-workbuddy.zip`。自动测试覆盖指南引用、经验隔离与撤回、并发保护、项目里程碑和搜索遗漏提示。各工具的菜单、授权与实际任务效果请在所用版本中核对。

</details>

## 设计参考

开发与验证方法参考 [Superpowers](https://github.com/obra/superpowers)、[Matt Pocock Skills](https://github.com/mattpocock/skills)、[Ponytail](https://github.com/DietrichGebert/ponytail)、[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)、[ECC](https://github.com/affaan-m/ECC) 和 [gstack](https://github.com/garrytan/gstack)。使用 dev-craft 无需另装这些项目。
