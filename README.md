# 课隙

面向大学生的课间任务清单。按截止时间优先扫描未完成任务，放不下的跳过，恰好用完也纳入。不会自动拆分长任务。

- [公网全栈站](https://kexi-study-26.helpfuldeck8.chatgpt.site/) · [健康检查](https://kexi-study-26.helpfuldeck8.chatgpt.site/health)
- [自动发布的前端](https://liweha.github.io/kexi-study-26/) · [仓库](https://github.com/liweha/kexi-study-26) · [流水线](https://github.com/liweha/kexi-study-26/actions)
- 点击“体验示例清单”即可创建独立免密演示账号，自动初始化五条记录。退出后重新体验会分配新账号。长期保存请先注册，再用同一用户名和密码登录。演示环境勿填真实敏感信息。

## 本地运行

Node.js 24.10 或以上，无外部运行依赖。在源码目录依次执行下列命令，Windows 也可双击 start.cmd。

    node lint.js
    node build.js
    node --test test.js
    node local.js

访问 http://127.0.0.1:8787 。端口可设置环境变量 PORT。首次访问 API 自动建表，本地 study.db 与云端 D1 相互独立。修改后重新构建并重启。测试使用内存库。安装 npm 的环境可用 npm ci 后执行相应 scripts，测试前先构建。

## 发布与验收

1. 在 Sites 创建 Worker 项目，使用平台分配的项目 ID，.openai/hosting.json 保持 d1 绑定 DB。执行 node build.js，将 dist/server/index.js 和 dist/.openai/hosting.json 作为同一版本上传并发布。确认公开访问和 /health 的 status 与 database 均为 ok。换域名时同步修改 public/ui.js 的 base。
2. GitHub 仓库 Settings → Pages 选择 GitHub Actions。push 和 PR 自动安装、检查语法及危险 DOM 写法、预构建测试对象、运行测试并构建。只有 main 的 push 全部通过才发布 dist/client。前端调用上述云端 API。Worker 更新需另外发布，Pages 不承载数据库。
3. 若失败，检查 Actions 的首个报错步骤。用新分支修复或 git revert 对应提交，经 PR 复测合并。线上回退前端可恢复上一版再推送，后端在 Sites 重新发布上一版。变更表结构前另做备份，回退代码不会恢复删除的数据。
4. 手工验收：体验后把 25 改成 10，应只推荐听力作业。新增任务后刷新和搜索，勾选后切换已完成，再撤销并删除。另开隐私窗口进入体验，应看不到首个窗口的新增任务。

## 文件

spec.md 为规格，AI_LOG.md 为迭代摘要，worker.js 包含 API、表结构及种子逻辑，local.js 提供 SQLite 适配，public 为浏览器端，test.js 为回归测试。登录令牌在标签页会话内保存，一天过期。公共演示账号尚无定期清理任务，正式长期运行前应增加限流与过期数据清理。
