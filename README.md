# Offer Copilot Skills Sanitized

Offer Copilot 是一组面向求职流程的自动化工具示例，包含一个 Chrome 简历快速填写扩展，以及 3 个可安装的求职自动化 Skill。

这个仓库适合用于：

- 在招聘网站填写简历时减少重复复制粘贴
- 按个人偏好筛选合适岗位
- 将岗位或投递进度写入飞书多维表格
- 对面试录音或转录稿生成结构化复盘

仓库中的配置均为公开示例，飞书 token、Base table id、文档 token 等均使用占位符。使用者需要按自己的飞书空间和求职偏好完成配置。

## 目录结构

```text
.
├── resume-autofill-开发版/       # Chrome 侧边栏简历快速填写扩展
├── skills/
│   ├── find-jobs/                # 查找与筛选岗位
│   │   ├── SKILL.md
│   │   ├── agents/openai.yaml
│   │   └── references/
│   │       └── job-preference.example.md
│   ├── record-job/               # 记录或更新投递信息
│   │   ├── SKILL.md
│   │   └── agents/openai.yaml
│   └── interview-review/         # 面试复盘
│       ├── SKILL.md
│       └── agents/openai.yaml
└── README.md
```

## Chrome 插件：Resume Autofill

`resume-autofill-开发版/` 是一个本地 Chrome 扩展。它把结构化简历信息展示在浏览器侧边栏中，用户先点击招聘页面里的目标输入框，再点击侧边栏里的内容块，即可把内容填入表单。

### 功能

- 侧边栏展示简历信息
- 点击内容块填入当前输入框
- 长按或右键复制文本
- 支持中英文展示切换
- 支持编辑页维护简历数据
- 支持模块顺序、隐藏字段、隐藏模块等显示配置

### 下载与安装

1. 点击仓库页面右上方绿色的 **Code**，选择 **Download ZIP**，然后解压；也可以使用 `git clone` 下载仓库。
2. 打开 Chrome，进入 `chrome://extensions/`。
3. 开启右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」。
5. 选择解压后的 `resume-autofill-开发版/` 目录。不要选择整个仓库目录。
6. 工具栏出现 Resume Autofill 图标后，安装完成。

### 首次配置

方式一：通过编辑页配置

1. 点击插件图标，打开侧边栏。
2. 点击「编辑我的信息」。
3. 填写基本信息、教育背景、实习经历、项目经历、奖项、求职意向和技能。
4. 点击「保存所有修改」。
5. 浏览器会下载新的 `resume-data.json` 和 `resume-config.json`。
6. 用下载的新文件替换 `resume-autofill-开发版/` 目录中的同名文件。
7. 回到 `chrome://extensions/`，点击本插件的刷新按钮。

方式二：直接编辑 JSON

- `resume-data.json`：简历内容。
- `resume-config.json`：侧边栏显示配置。

`resume-data.json` 主要字段：

| 字段 | 用途 |
|------|------|
| `basic` | 姓名、手机、邮箱、城市、个人网站等基本信息 |
| `education` | 教育背景数组 |
| `internship` | 实习或工作经历数组 |
| `projects` | 项目经历数组 |
| `awards` | 奖项荣誉数组 |
| `campusActivities` | 校园经历数组 |
| `jobTarget` | 求职意向 |
| `skills` | 语言、工具、英语成绩等技能 |
| `custom` | 自定义模块 |

### 使用方法

1. 打开任意招聘页面。
2. 点击要填写的输入框。
3. 在侧边栏中点击对应内容块。
4. 内容会填入当前输入框。
5. 如果只想复制内容，长按或右键内容块即可。
6. 使用「中 / EN」切换展示语言；英文为空时会自动回退到中文。

## Skills

仓库包含 3 个采用标准 `SKILL.md` 目录结构的 Skill，可用于 Codex、Claude Code 和 OpenClaw。三个平台都能读取 Skill 的核心说明与配套资源；`agents/openai.yaml` 是 Codex 的界面元数据，Claude Code 和 OpenClaw 会忽略该文件，不影响使用。

### 包含内容

- `find-jobs`：浏览招聘网站，按偏好筛选岗位，并可在用户确认后写入飞书。
- `record-job`：从岗位详情页或投递记录页提取信息，查重后新增或更新飞书记录。
- `interview-review`：分析面试录音或转录稿，生成 Q&A 拆分、逐题分析和改进答案。
- `find-jobs/references/job-preference.example.md`：公开的求职偏好模板，不是独立 Skill。

### 通过对话安装（Codex / Claude Code / OpenClaw）

最简单的方式是把本仓库链接发给 Codex、Claude Code 或 OpenClaw，并说明要安装的 Skill。此方式要求当前会话可以访问 GitHub，并具有写入本地 Skill 目录或执行安装命令的权限。

通用请求示例：

```text
请从这个 GitHub 仓库安装 find-jobs、record-job 和 interview-review：
https://github.com/YUE-XINYI/OfferCopilot-Skills-Sanitized
它们分别位于 skills/find-jobs、skills/record-job 和
skills/interview-review。请使用当前平台的个人或全局 Skill 目录安装，
完成后告诉我安装位置和验证结果。
```

如果希望明确指定平台，可以补充：

```text
Codex：请安装到 ~/.codex/skills/。
Claude Code：请安装到 ~/.claude/skills/。
OpenClaw：请使用 openclaw skills install 分别安装这三个目录；
如需所有本地 agent 共用，请使用 --global。
```

也可以只安装其中一个，例如：

```text
请从下面的 GitHub 仓库安装 skills/find-jobs，并使用当前平台推荐的
个人 Skill 目录：
https://github.com/YUE-XINYI/OfferCopilot-Skills-Sanitized
```

如果平台无法直接完成安装，请使用后文对应平台的手动安装命令。安装完成后，可以直接描述任务，也可以明确调用 Skill：

```text
Codex：使用 $find-jobs 帮我查看这家公司有哪些适合的岗位。
Claude Code：使用 /find-jobs 帮我查看这家公司有哪些适合的岗位。
OpenClaw：使用 /skill find-jobs 帮我查看这家公司有哪些适合的岗位。
```

### 手动安装到 Codex

打开终端，依次运行以下命令。第一条命令会自动把本仓库下载到电脑，无需提前在 GitHub 页面手动下载；后面的命令会创建 Codex 的个人 Skill 目录，并将三个 Skill 复制进去：

```bash
git clone https://github.com/YUE-XINYI/OfferCopilot-Skills-Sanitized.git
mkdir -p ~/.codex/skills
cp -R OfferCopilot-Skills-Sanitized/skills/find-jobs ~/.codex/skills/
cp -R OfferCopilot-Skills-Sanitized/skills/record-job ~/.codex/skills/
cp -R OfferCopilot-Skills-Sanitized/skills/interview-review ~/.codex/skills/
```

全部命令执行完成后，重新打开 Codex 或开始下一次对话即可使用。若目标目录中已经存在同名 Skill，请先备份个人配置，再决定覆盖或合并。

### 安装到 Claude Code

Claude Code 使用相同的 `SKILL.md` 结构。将 Skill 文件夹复制到个人目录后，可在所有项目中使用：

```bash
git clone https://github.com/YUE-XINYI/OfferCopilot-Skills-Sanitized.git
mkdir -p ~/.claude/skills
cp -R OfferCopilot-Skills-Sanitized/skills/find-jobs ~/.claude/skills/
cp -R OfferCopilot-Skills-Sanitized/skills/record-job ~/.claude/skills/
cp -R OfferCopilot-Skills-Sanitized/skills/interview-review ~/.claude/skills/
```

Claude Code 可根据 `description` 自动调用，也可以使用 `/find-jobs`、`/record-job` 或 `/interview-review` 手动调用。若只想在当前项目使用，请复制到项目内的 `.claude/skills/`。

### 安装到 OpenClaw

OpenClaw 同样支持 Agent Skills 格式。下载仓库后，分别安装三个 Skill：

```bash
git clone https://github.com/YUE-XINYI/OfferCopilot-Skills-Sanitized.git
openclaw skills install ./OfferCopilot-Skills-Sanitized/skills/find-jobs
openclaw skills install ./OfferCopilot-Skills-Sanitized/skills/record-job
openclaw skills install ./OfferCopilot-Skills-Sanitized/skills/interview-review
openclaw skills list
```

以上命令默认安装到当前 OpenClaw workspace。需要让本机所有 OpenClaw agent 共用时，可在每条安装命令后添加 `--global`。安装后可直接描述任务，或使用 `/skill find-jobs` 等名称明确调用。

> 兼容性说明：本仓库遵循的是 Skill 文件格式。实际执行网页浏览、飞书写入和录音转写时，对应平台仍需具备浏览器控制、飞书 CLI/API 和转写工具，并由使用者完成授权与占位符配置。

### 使用示例

安装完成后，可以直接用自然语言描述任务，Agent 会根据 `description` 判断是否调用对应 Skill。

#### 查找与筛选岗位

```text
帮我看看字节跳动和阿里巴巴最近有哪些适合 AI 产品经理的校招岗位，
优先上海和杭州。先整理岗位名称、城市、JD 摘要和推荐理由，
不要直接写入飞书，等我确认后再记录。
```

#### 记录投递信息

先在浏览器中打开岗位详情页或投递记录页，然后输入：

```text
帮我记录当前页面的投递信息。请提取公司、岗位、城市、投递状态、
JD 和链接，先检查是否已有重复记录，展示给我确认后再写入飞书。
```

#### 面试复盘

```text
帮我复盘这次产品经理一面。录音文件是 /path/to/interview.m4a，
请整理面试官问题和我的原版回答，逐题分析优缺点，给出改进答案，
最后生成一份本地 Markdown 复盘文档。
```

将示例中的文件路径替换为自己电脑上的真实录音或转录稿路径。如果还提供了准备文档或简历，也可以一起交给 Agent 对照分析。

#### 明确指定 Skill

如果 Agent 没有自动调用，或希望明确指定工作流，可使用对应平台的调用方式：

| 平台 | 示例 |
|------|------|
| Codex | `使用 $find-jobs 帮我筛选上海的 AI 产品经理岗位。` |
| Claude Code | `/find-jobs 帮我筛选上海的 AI 产品经理岗位。` |
| OpenClaw | `/skill find-jobs 帮我筛选上海的 AI 产品经理岗位。` |

另外两个 Skill 可将名称替换为 `record-job` 或 `interview-review`。

### 个性化配置

安装后建议先完成以下配置：

- 编辑已安装的 `find-jobs/references/job-preference.example.md`，换成自己的岗位、城市和公司偏好；也可以另建个人偏好文件，并在使用时把路径告诉当前 Agent。
- 在需要写入飞书的 `SKILL.md` 中替换 `<YOUR_BASE_TOKEN>`、`<YOUR_TABLE_ID>` 等占位符。
- 完成飞书授权，并确认当前账号有目标多维表格或文档的读写权限。

如果不配置飞书，`find-jobs` 仍可用于筛选和展示岗位，`interview-review` 仍可生成本地 Markdown 文档；涉及远程写入的步骤会暂停并提示配置。

## 飞书配置

`skills/find-jobs/SKILL.md` 和 `skills/record-job/SKILL.md` 默认使用飞书多维表格作为岗位追踪表。`skills/interview-review/SKILL.md` 可选使用飞书文档和飞书 Base。

使用飞书写入前，需要替换以下占位符：

| 占位符 | 含义 |
|--------|------|
| `<YOUR_BASE_TOKEN>` | 飞书多维表格 app/base token |
| `<YOUR_TABLE_ID>` | 目标数据表 table id |
| `<YOUR_LARK_HOST>` | 飞书域名，例如 `feishu.cn` |
| `<YOUR_REVIEW_DOC_FOLDER_TOKEN>` | 面试复盘文档保存位置，可选 |
| `<YOUR_INTERVIEW_TRACKING_BASE_TOKEN>` | 面试追踪 Base token，可选 |
| `<YOUR_INTERVIEW_TRACKING_TABLE_ID>` | 面试追踪表 table id，可选 |

### 岗位追踪表字段建议

| 字段名 | 建议类型 |
|--------|---------|
| 公司 | 文本 |
| 机构类型 | 多选 |
| 岗位 | 文本 |
| JD | 文本 |
| 城市 | 多选 |
| 目前状态 | 单选 |
| 投递截止时间 | 日期 |
| 链接 | URL 或文本 |
| 时间线1-投递 | 日期 |
| 时间线2-笔试 | 日期 |
| 时间线3-一面 | 日期 |
| 时间4-二面 | 日期 |
| 备注 | 文本 |

Skill 示例默认按字段名写入，不依赖字段 ID。

### 运行环境

建议准备：

- 可控制浏览器页面的工具，用于打开招聘页面、读取页面内容和检测登录状态。
- 飞书 CLI 或等价 API 调用能力。
- 已完成飞书登录授权，并确认当前账号能读写目标 Base / 文档。
- 如使用 `interview-review` 的录音转写能力，建议安装 `mlx-whisper` 或 `openai-whisper`。

## 推荐使用流程

1. 安装 Resume Autofill 插件。
2. 在插件中维护自己的结构化简历信息。
3. 修改 `skills/find-jobs/references/job-preference.example.md`，写入自己的岗位偏好。
4. 配置飞书多维表格字段和 token。
5. 使用 `$find-jobs` 筛选岗位。
6. 使用 `$record-job` 记录投递进度。
7. 面试后使用 `$interview-review` 生成复盘文档。

## License

本仓库当前未指定开源协议。使用、分发或二次开发前，请根据你的发布目标补充合适的 License。
