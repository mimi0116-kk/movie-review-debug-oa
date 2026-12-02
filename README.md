# Movie Review Debug OA

原创 Node.js 电影评论 API 调试练习，适合一对一课堂，建议限时 25 分钟。

Bug report：“有用户发出了包含敏感词的评论。”

## 开始

需要 Node.js >=22.12。

```sh
cd student
npm ci
npm test
```

初始项目包含需要修复的业务问题，部分测试失败是练习的起始状态。请根据测试、HTTP 响应和代码定位问题，修改生产代码，使全部测试通过。

单独运行用例：

```sh
npm test -- --grep "首次违规"
```

手动启动 API：

```sh
npm start
```

详细 API 契约、预置用户及交付要求见 [学生说明](student/README.md)。

## 结构

- `student/src/`：Express app、路由、controller、审核及内存 store。
- `student/test/`：Mocha + Supertest 公开集成测试。

测试直接调用 Express app，无需手动启动服务。无数据库、Docker 或前端。
