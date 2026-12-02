import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

const body = comment => ({ rating: 4, title: 'My review', comment });
const post = (app, comment, user = 'alice', title = 'My review') =>
  request(app).post('/movies/movie-1/reviews').set('x-user-id', user)
    .send({ ...body(comment), title });

describe('POST /movies/:movieId/reviews', () => {
  let app;
  beforeEach(() => { app = createApp(); });

  it('正常发布返回 201 并保存评论', async () => {
    const res = await post(app, 'A lovely movie');
    assert.equal(res.status, 201);
    assert.equal(app.locals.store.reviews.length, 1);
    assert.equal(res.body.movieId, 'movie-1');
    assert.equal(res.body.userId, 'alice');
    assert.deepEqual(res.body, {
      id: '1', movieId: 'movie-1', userId: 'alice',
      rating: 4, title: 'My review', comment: 'A lovely movie',
    });
    assert.deepEqual(app.locals.store.reviews[0], res.body);
    assert.equal(app.locals.store.findUser('alice').violationCount, 0);
  });

  it('首次违规返回 400 且不保存评论', async () => {
    const res = await post(app, 'This is spamword');
    assert.equal(res.status, 400);
    assert.equal(app.locals.store.reviews.length, 0);
    assert.equal(app.locals.store.findUser('alice').violationCount, 1);
    assert.equal(res.body.isFlagged, false);
    assert.equal(res.body.message, 'Comment contains inappropriate words');
  });

  it('违规响应包含本次命中词列表', async () => {
    const res = await post(app, 'badword then spamword');
    assert.deepEqual(res.body.inappropriateWords, ['spamword', 'badword']);
    assert.equal(res.status, 400);
  });

  it('第三次违规立即保存标记并拒绝后续请求', async () => {
    const res = await post(app, 'spamword', 'bob');
    assert.equal(res.status, 400);
    assert.equal(res.body.isFlagged, true);
    assert.equal(app.locals.store.findUser('bob').violationCount, 3);
    assert.equal(app.locals.store.findUser('bob').isFlagged, true);
    const next = await post(app, 'A good movie', 'bob');
    assert.equal(next.status, 403);
    assert.equal(app.locals.store.findUser('bob').violationCount, 3);
    assert.equal(app.locals.store.reviews.length, 0);
  });

  it('已标记用户的任何评论返回 403', async () => {
    for (const comment of ['Nice movie', 'spamword']) {
      const res = await post(app, comment, 'carol');
      assert.equal(res.status, 403);
    }
    assert.equal(app.locals.store.reviews.length, 0);
    assert.equal(app.locals.store.findUser('carol').violationCount, 3);
  });

  it('前两次违规分别累计且保持未标记', async () => {
    for (let count = 1; count <= 2; count += 1) {
      const res = await post(app, 'spamword');
      assert.equal(res.status, 400);
      assert.equal(res.body.isFlagged, false);
      assert.deepEqual(app.locals.store.findUser('alice'), {
        id: 'alice', violationCount: count, isFlagged: false,
      });
      assert.equal(app.locals.store.reviews.length, 0);
    }
  });

  it('连续违规响应仅包含各自本次命中词', async () => {
    for (const word of ['spamword', 'badword']) {
      const res = await post(app, word);
      assert.equal(res.status, 400);
      assert.deepEqual(res.body.inappropriateWords, [word]);
    }
    assert.equal(app.locals.store.findUser('alice').violationCount, 2);
    assert.equal(app.locals.store.reviews.length, 0);
  });

  it('同一应用内用户的违规状态互不影响', async () => {
    const bobBefore = structuredClone(app.locals.store.findUser('bob'));
    const carolBefore = structuredClone(app.locals.store.findUser('carol'));
    const res = await post(app, 'spamword', 'alice');
    assert.equal(res.status, 400);
    assert.equal(app.locals.store.findUser('alice').violationCount, 1);
    assert.deepEqual(app.locals.store.findUser('bob'), bobBefore);
    assert.deepEqual(app.locals.store.findUser('carol'), carolBefore);
    assert.equal(app.locals.store.reviews.length, 0);
  });

  it('已标记用户提交无效字段仍返回 403', async () => {
    const res = await request(app).post('/movies/movie-1/reviews')
      .set('x-user-id', 'carol')
      .send({ rating: 8, title: null, comment: null });
    assert.equal(res.status, 403);
    assert.deepEqual(app.locals.store.findUser('carol'), {
      id: 'carol', violationCount: 3, isFlagged: true,
    });
    assert.equal(app.locals.store.reviews.length, 0);
  });

  it('匹配忽略大小写并按词表顺序返回', async () => {
    const res = await post(app, 'BADWORD, SpAmWoRd!');
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.inappropriateWords, ['spamword', 'badword']);
  });

  it('重复及多个命中每条只累计一次违规', async () => {
    for (let count = 1; count <= 2; count += 1) {
      const res = await post(app, 'spamword spamword BADWORD badword');
      assert.equal(res.status, 400);
      assert.deepEqual(res.body.inappropriateWords, ['spamword', 'badword']);
      assert.equal(app.locals.store.findUser('alice').violationCount, count);
      assert.equal(res.body.isFlagged, false);
    }
    assert.equal(app.locals.store.reviews.length, 0);
  });

  it('完整英文单词边界允许词内片段', async () => {
    const res = await post(app, 'spamwords xbadword badwordish');
    assert.equal(res.status, 201);
    assert.equal(app.locals.store.findUser('alice').violationCount, 0);
    assert.equal(app.locals.store.reviews.length, 1);
  });

  it('标点分隔的完整单词仍被识别', async () => {
    const res = await post(app, '(badword)!');
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.inappropriateWords, ['badword']);
  });

  it('仅审核 comment，标题可包含词表内容', async () => {
    const res = await post(app, 'A good movie', 'alice', 'spamword badword');
    assert.equal(res.status, 201);
    assert.equal(app.locals.store.reviews.length, 1);
    assert.equal(app.locals.store.findUser('alice').violationCount, 0);
  });

  it('未知用户返回 401', async () => {
    const res = await post(app, 'Nice', 'unknown');
    assert.equal(res.status, 401);
    assert.equal(app.locals.store.reviews.length, 0);
  });

  it('无效请求体返回 422', async () => {
    const res = await request(app).post('/movies/movie-1/reviews')
      .set('x-user-id', 'alice').send({ rating: 8, title: 'Review', comment: 'Nice' });
    assert.equal(res.status, 422);
    assert.equal(app.locals.store.reviews.length, 0);
  });
});
