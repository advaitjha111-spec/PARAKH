import type { Engine, Json, Input } from './contracts.cjs'
import type { IncomingMessage, ServerResponse } from 'node:http'
const { randomUUID }: typeof import('node:crypto') = require('node:crypto')
const { REVISION, judge, usesTarget }: Engine = require('../web/engine')
function store(db: import('node:sqlite').DatabaseSync) {
  const day = 86400000
  db.exec(`CREATE TABLE IF NOT EXISTS learner(id TEXT PRIMARY KEY,expires INTEGER);
 CREATE TABLE IF NOT EXISTS attempt(id TEXT PRIMARY KEY,owner TEXT,created INTEGER,revision TEXT,request TEXT,body TEXT,failed INTEGER,revealed INTEGER DEFAULT 0,unique(owner,request));
 CREATE TABLE IF NOT EXISTS progress(owner TEXT,task INTEGER,revision TEXT,highest INTEGER,PRIMARY KEY(owner,task,revision));
 CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,created INTEGER);
 CREATE INDEX IF NOT EXISTS recent ON attempt(owner,created DESC);`)
  function purge() {
    db.prepare('DELETE FROM learner WHERE expires<=?').run(Date.now())
    db.exec(
      'DELETE FROM attempt WHERE owner NOT IN (SELECT id FROM learner); DELETE FROM progress WHERE owner NOT IN (SELECT id FROM learner); DELETE FROM outbox WHERE id NOT IN (SELECT id FROM attempt)',
    )
  }
  purge()
  function identity(req: IncomingMessage, res: ServerResponse, secure = false) {
    let owner = req.headers.cookie?.match(/(?:^|; *)parakh=([a-f0-9-]{36})(?:;|$)/)?.[1]
    if (
      owner &&
      db.prepare('SELECT id FROM learner WHERE id=? AND expires>?').get(owner, Date.now())
    )
      return owner
    if (req.method !== 'GET') return null
    purge()
    owner = randomUUID()
    db.prepare('INSERT INTO learner VALUES(?,?)').run(owner, Date.now() + 30 * day)
    res.setHeader(
      'Set-Cookie',
      'parakh=' +
        owner +
        '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=2592000' +
        (secure ? '; Secure' : ''),
    )
    return owner
  }
  function run(owner: string | null, route: string, b: Input, json: Json) {
    const replay = route === '/api/reveal'
    if (!owner) return json(401, { error: 'Reload to start a session' })
    if (
      !b ||
      typeof b !== 'object' ||
      Array.isArray(b) ||
      Object.keys(b).some(
        (k) =>
          !(
            replay ? ['id'] : ['task', 'target', 'array', 'round', 'requestId', 'revision']
          ).includes(k),
      )
    )
      return json(400, { error: 'schema' })
    let saved: Record<string, import('node:sqlite').SQLOutputValue> | undefined
    if (replay) {
      if (typeof b.id !== 'string') return json(400, { error: 'id' })
      saved = db.prepare('SELECT * FROM attempt WHERE owner=? AND id=?').get(owner, b.id)
      if (!saved) return json(404, { error: 'missing run' })
      if (typeof saved.body !== 'string') throw Error('Invalid saved input')
      b = JSON.parse(saved.body)
    }
    const { task, target, array, round = 1, requestId = randomUUID(), revision = REVISION } = b
    if (
      typeof task !== 'number' ||
      !Array.isArray(array) ||
      !array.every((v) => typeof v === 'number') ||
      (target !== undefined && typeof target !== 'number') ||
      typeof round !== 'number'
    )
      return json(400, { error: 'schema' })
    if ((saved?.revision ?? revision) !== REVISION) return json(409, { error: 'revision' })
    if (
      typeof requestId !== 'string' ||
      !/^[-a-zA-Z0-9_]{1,80}$/.test(requestId) ||
      usesTarget.includes(task) !== Object.hasOwn(b, 'target')
    )
      return json(400, { error: 'schema' })
    const body = JSON.stringify({ task, target, array, round })
    saved ??= db.prepare('SELECT * FROM attempt WHERE owner=? AND request=?').get(owner, requestId)
    if (saved && saved.body !== body) return json(409, { error: 'request conflict' })
    const r = judge(task, array, target, round),
      id = saved?.id ?? randomUUID()
    if (typeof id !== 'string') throw Error('Invalid stored id')
    if (
      round === 2 &&
      !db
        .prepare('SELECT 1 FROM progress WHERE owner=? AND task=? AND revision=?')
        .get(owner, task, REVISION)
    )
      return json(409, { error: 'complete round one' })
    if (replay) db.prepare('UPDATE attempt SET revealed=1 WHERE id=?').run(id)
    if (!saved) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const now = Date.now()
        db.prepare('INSERT INTO attempt VALUES(?,?,?,?,?,?,?,0)').run(
          id,
          owner,
          now,
          REVISION,
          requestId,
          body,
          +r.fail,
        )
        if (r.fail)
          db.prepare(
            'INSERT INTO progress VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET highest=max(highest,excluded.highest)',
          ).run(owner, task, REVISION, round)
        db.prepare('INSERT INTO outbox VALUES(?,?)').run(id, now)
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    }
    if (!r.fail && !replay) {
      delete r.ref
      delete r.divergence
    }
    return json(200, { id, revision: REVISION, credited: r.fail, ...r })
  }
  return {
    identity,
    run,
    history: (owner: string | null) =>
      db
        .prepare(
          'SELECT id,created,failed,revealed FROM attempt WHERE owner=? ORDER BY created DESC LIMIT 50',
        )
        .all(owner),
  }
}

export type StoreFactory = typeof store
module.exports = store
