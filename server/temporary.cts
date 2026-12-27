import type { DatabaseSync } from 'node:sqlite'

// Short-lived data follows the same local database as the attempt cache.
function temporary<T>(db:DatabaseSync, kind:string, limit:number){
 db.exec(`CREATE TABLE IF NOT EXISTS temporary_items(
   kind TEXT NOT NULL, token TEXT NOT NULL, owner TEXT NOT NULL,
   expires INTEGER NOT NULL, payload TEXT NOT NULL, UNIQUE(kind,token));
   CREATE INDEX IF NOT EXISTS temporary_expiry ON temporary_items(expires);
   CREATE INDEX IF NOT EXISTS temporary_owner ON temporary_items(kind,owner);`)
 const purge=db.prepare('DELETE FROM temporary_items WHERE expires<=?')
 const find=db.prepare('SELECT payload FROM temporary_items WHERE kind=? AND token=? AND owner=? AND expires>?')
 const recent=db.prepare('SELECT payload FROM temporary_items WHERE kind=? AND owner=? AND expires>? ORDER BY rowid')
 const put=db.prepare('INSERT OR REPLACE INTO temporary_items VALUES(?,?,?,?,?)')
 const trim=db.prepare('DELETE FROM temporary_items WHERE rowid IN (SELECT rowid FROM temporary_items WHERE kind=? ORDER BY rowid DESC LIMIT -1 OFFSET ?)')
 const remove=db.prepare('DELETE FROM temporary_items WHERE kind=? AND token=? AND owner=?')
 const decode=(r:Record<string,unknown>):T=>JSON.parse(String(r.payload))
 purge.run(Date.now())
 return {
  purge:()=>purge.run(Date.now()),
  get(owner:string,token:string){
   const found=find.get(kind,token,owner,Date.now())
   return found?decode(found):undefined
  },
  list(owner:string){return recent.all(kind,owner,Date.now()).map(decode)},
  set(owner:string,token:string,item:T){
   const now=Date.now()
   purge.run(now)
   put.run(kind,token,owner,now+900000,JSON.stringify(item))
   trim.run(kind,limit)
  },
  delete(owner:string,token:string){remove.run(kind,token,owner)}
 }
}
module.exports={temporary}
export type Temporary=typeof temporary
