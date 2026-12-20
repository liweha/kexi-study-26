# 课隙 · 需求规格
方向为效率工具。大学生在课间只有十几分钟，长清单无法直接回答先做什么。输入空闲时长，选出截止日期最早且能完成的任务组合。
## 数据与接口
users(id,name 唯一,salt,hash)，sessions(token 摘要,uid,expiry)，tasks(id,uid,title,minutes,due,done)。日期采用 YYYY-MM-DD，完成状态取 0 或 1。每次查询、修改和删除均限定 uid。
POST /api/register、/api/login 接收 name 与 password，返回一天有效的随机令牌，浏览器以 sessionStorage 保存并通过 Authorization 发送，以支持跨站前后端。POST /api/logout 注销。POST /api/demo 新建独立演示空间并写入种子。GET /api/tasks 返回 name 和 tasks 数组。POST /api/tasks 接收 title、minutes、due，PATCH /api/tasks/:id 接收 done，DELETE 同路径移除。成功返回 JSON，输入错误 400，未登录 401，无记录 404，重名 409。GET /health 验证数据库。
## 可验收任务
1. 健康检查返回 ok，错误路径有返回入口。
2. 注册后退出再登录，错误口令拒绝。
3. 创建 1 至 480 分钟任务，刷新仍在，拒绝空标题和无效日期。
4. 能搜索、筛选、完成、撤销、删除，其他账户无法修改。
5. 给定 25 分钟和按日期排列的 15、20、10 分钟任务，选中第一和第三项，等于预算也纳入。
6. 演示入口写入示例，两个浏览器独立。流水线检查失败禁止发布，主分支通过后发布。

