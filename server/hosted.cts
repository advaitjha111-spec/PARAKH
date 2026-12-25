const { create }: { create: import('./main.cts').Create } = require('./main.cts')
const { isAbsolute } = require('node:path')

// A single HTTPS reverse proxy must preserve Host and terminate TLS.
function hosted(env: NodeJS.ProcessEnv, request = fetch) {
  const origin = new URL(env.PARAKH_ORIGIN || '')
  if (
    origin.protocol !== 'https:' ||
    origin.origin !== env.PARAKH_ORIGIN ||
    origin.hostname.includes('*')
  )
    throw Error('PARAKH_ORIGIN must be an exact HTTPS origin without a trailing slash')
  const dbFile = env.PARAKH_DB
  if (!dbFile || !isAbsolute(dbFile))
    throw Error('Set PARAKH_DB to an absolute persistent database path')
  const limit = Number(env.SARVAM_DAILY_CALLS || 0)
  if (!Number.isSafeInteger(limit) || limit < 0 || (limit && !env.SARVAM_API_KEY))
    throw Error('Set a nonnegative daily call limit and configure a key for live calls')
  return create({
    dbFile,
    request,
    key: limit ? env.SARVAM_API_KEY : '',
    hosting: {
      accept(req) {
        const { host, origin: source } = req.headers
        return (
          host === origin.host &&
          (source === origin.origin || (source === undefined && req.method === 'GET'))
        )
      },
      quota(db) {
        db.exec(
          'CREATE TABLE IF NOT EXISTS provider_usage(day TEXT PRIMARY KEY, calls INTEGER NOT NULL)',
        )
        // Reserve before sending, including retries and model-based review calls.
        const reserve = db.prepare(`INSERT INTO provider_usage(day,calls) VALUES(date('now'),1)
        ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls < ?`)
        return () => limit > 0 && reserve.run(limit).changes === 1
      },
    },
  })
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
  const app = hosted(process.env)
  app.listen(port, '0.0.0.0', () => console.log('Connected Lab listening on port', port))
  process.once('SIGTERM', () => app.close())
}
module.exports = { hosted }
