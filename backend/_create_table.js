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
  CREATE TABLE IF NOT EXISTS topic_evaluatees (
    topic_id BIGINT UNSIGNED NOT NULL,
    user_id  BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (topic_id, user_id),
    FOREIGN KEY (topic_id) REFERENCES evaluation_topics(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE
  )
`).then(() => {
    console.log('Table topic_evaluatees created successfully');
    db.destroy();
}).catch(e => {
    console.error('Error:', e.message);
    db.destroy();
});
