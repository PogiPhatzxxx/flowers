// Production uses the hosting platform's database. SQLite is opt-in for local development.
let connection;
async function connect() {
  const env = process.env;
  let query;
  if (env.DB_HOST) {
    const pool = require('mysql2/promise').createPool({
      host:env.DB_HOST, port:Number(env.DB_PORT || 3306), database:env.DB_NAME,
      user:env.DB_USER, password:env.DB_PASSWORD, connectionLimit:4
    });
    query = async (sql, args=[]) => (await pool.execute(sql,args))[0];
  } else if (env.LOCAL_FLOWERS_DB) {
    const db = new (require('node:sqlite').DatabaseSync)(env.LOCAL_FLOWERS_DB);
    query = async (sql,args=[]) => {
      const stmt=db.prepare(sql);
      if(sql.startsWith('SELECT')) return stmt.all(...args);
      return {affectedRows:stmt.run(...args).changes};
    };
  } else throw Error('Database unavailable');
  await query(`CREATE TABLE IF NOT EXISTS flower_cards (
    id VARCHAR(64) PRIMARY KEY, owner_hash VARCHAR(64) NOT NULL, payload MEDIUMTEXT NOT NULL,
    state VARCHAR(20) NOT NULL, due BIGINT, destination TEXT, opened INTEGER DEFAULT 0,
    reaction TEXT, expires BIGINT NOT NULL)`);
  return query;
}
module.exports = async function query(sql,args) {
  connection ||= connect().catch(error=>{connection=null;throw error});
  return (await connection)(sql,args);
};
