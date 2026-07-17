# Offer Copilot Skills Sanitized

这个目录包含两部分：

- `resume-autofill-开发版/`：Chrome 侧边栏简历快速填写插件。
- `find-jobs.md`、`record-job.md`、`job-preference.md`：求职自动化 Skill 示例。

所有公开文件均为脱敏示例，不包含作者真实简历、投递记录、飞书 Base token 或字段 ID。

## Chrome 插件使用

1. 打开 `chrome://extensions/`。
2. 开启「开发者模式」。
3. 点击「加载已解压的扩展程序」。
4. 选择 `resume-autofill-开发版/` 目录。
5. 按插件 README 填写并替换本地 `resume-data.json`。

注意：
- 不要把填好真实信息的 `resume-data.json` 提交到公开仓库。
- 如需公开发布，请确认 `resume-data.json` 仍为空模板。
- `resume-autofill-开发版/sidepanel.html` 中的「使用说明 / 问卷反馈」链接是示例入口，发布前可替换为自己的公开文档或删除。

## Skill 使用前配置

### 1. 自定义偏好

编辑 `job-preference.md`：

- 岗位优先级
- 城市优先级
- 实习类型要求
- 目标公司与推荐岗位

这里的内容是示例配置，使用者应替换成自己的求职偏好。

### 2. 替换飞书占位符

在 `find-jobs.md` 和 `record-job.md` 中替换：

- `<YOUR_BASE_TOKEN>`：飞书多维表格 app/base token。
- `<YOUR_TABLE_ID>`：目标数据表 table id。
- `<YOUR_LARK_HOST>`：飞书域名，例如 `feishu.cn` 或企业自定义域。

### 3. 准备飞书表字段

建议在飞书多维表格中准备以下字段：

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

Skill 示例默认使用字段名写入，不依赖字段 ID。

### 4. 准备运行环境

Skill 示例假设使用者具备：

- 可控制浏览器页面的工具，用于打开招聘页面、读取页面内容、检测登录状态。
- 飞书 CLI 或等价 API 调用能力，用于写入多维表格。
- 已完成飞书登录授权，并能以用户身份写入目标 Base。

## 发布前检查

上传 GitHub 前建议检查：

```bash
rg -n "YOUR_BASE_TOKEN|YOUR_TABLE_ID|my.feishu.cn|手机号|身份证|真实投递|字段ID|fld" .
```

如果命中真实 token、真实链接或个人信息，应先替换为占位符。

