const { neon } = require("@neondatabase/serverless");

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error("Missing DATABASE_URL. Add it to your .env file.");
}

const sql = neon(DATABASE_URL);

module.exports = {
  sql,
};
