# Movie Review Debug OA

原创 Node.js 调试练习，建议限时 **25 分钟**。

## Bug report

“有用户发出了包含敏感词的评论。”

你接手一个已有的电影评论 API。请通过公开测试、HTTP 响应和生产代码确认原因，修复行为并验证结果。

## 安装与运行

要求 Node.js 22.12 或以上版本（建议使用 Node.js 22）。

```sh
npm ci
npm test
npm test -- --grep "首次违规"
npm test -- --grep "本次命中词列表"
npm start
```

测试直接调用 Express app，无需启动服务。`npm start` 默认监听 3000，可用 `PORT=3001 npm start` 改端口。服务每次重启恢复内存初始数据。

```sh
curl -i http://localhost:3000/movies/movie-1/reviews \
  -H 'Content-Type: application/json' -H 'x-user-id: alice' \
  -d '{"rating":4,"title":"My review","comment":"This is spamword"}'
```

## API 契约

`POST /movies/:movieId/reviews`

`x-user-id` 是模拟题的用户识别方式。预置用户：`alice`（0 次违规、未标记）、`bob`（2 次违规、未标记）、`carol`（3 次违规、已标记）。电影 ID 为任意路径字符串。

JSON 请求体：`rating` 为 1–5 的整数，`title`、`comment` 为字符串。未知用户返回 401；未标记用户请求体无效时返回 422。

- 只审核 `comment`。固定玩具词表依次为 `spamword`、`badword`。匹配忽略大小写，按完整英文单词匹配（JavaScript 正则的 `\b` 边界）。命中词用词表里的小写形式，按词表顺序去重。
- 未标记用户发布正常评论：201，返回保存的评论（`id`、`movieId`、`userId`、`rating`、`title`、`comment`），违规次数不变。
- 未标记用户发布违规评论：400，不保存评论；每条违规评论只累计一次，即使命中多个词。
- 400 响应包含 `message: "Comment contains inappropriate words"`、本次命中的 `inappropriateWords` 数组、`isFlagged`。前两次违规返回 `false`；累计达到 3 时立即保存标记，本次响应返回 `true`。
- 已标记用户提交任何评论：403，不保存评论，不增加违规次数。该检查优先于请求体校验。

所有数据仅保存在内存中。`createApp(seed)` 支持独立初始数据；测试通过 `app.locals.store` 检查持久化状态。

## 交付要求

允许阅读所有测试、添加临时日志、修改生产代码。请保留现有测试及 API 契约，修复生产行为，不要通过改断言或硬编码测试数据绕过问题。

交付修改后的生产代码、完整测试运行结果，以及简短说明：观察到的现象、定位依据、修复理由。结束前清理临时日志。
