// Udělá z registrované uživatelky správkyni článků: npm run db:make-admin -- email@example.cz
import pg from "pg";

const email = process.argv[2];
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rowCount } = await client.query(
  `INSERT INTO admins (user_id) SELECT id::text FROM neon_auth."user" WHERE email = $1 ON CONFLICT DO NOTHING`,
  [email],
);
await client.end();
console.log(rowCount ? `admin: ${email}` : `uživatelka ${email} nenalezena (nebo už je admin)`);
