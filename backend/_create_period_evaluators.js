const knex = require('knex');
const db = knex({
    client: 'mysql2',
    connection: {
        host: '127.0.0.1',
        user: 'root',
        password: 'rootpassword',
        database: 'skills_db',
        port: 3306
    }
});

db.raw(`
  CREATE TABLE IF NOT EXISTS period_evaluators (
    period_id BIGINT UNSIGNED NOT NULL,
    user_id   BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (period_id, user_id),
    FOREIGN KEY (period_id) REFERENCES evaluation_periods(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE
  )
`).then(() => {
    console.log('Table period_evaluators created successfully');
    db.destroy();
}).catch(e => {
    console.error('Error:', e.message);
    db.destroy();
});
