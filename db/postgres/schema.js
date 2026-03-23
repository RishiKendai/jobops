const { sql } = require("./client");

async function initDatabase() {
  await sql`
    CREATE TABLE IF NOT EXISTS job_tracker_entries (
      id UUID PRIMARY KEY,
      company TEXT NOT NULL,
      fit_status TEXT NOT NULL DEFAULT 'medium'
        CHECK (fit_status IN ('easy', 'medium', 'strong')),
      package_range TEXT NOT NULL DEFAULT '',
      referral_contact TEXT NOT NULL DEFAULT '',
      messaged BOOLEAN NOT NULL DEFAULT false,
      messaged_date DATE,
      response_referral_status TEXT NOT NULL DEFAULT 'no_response'
        CHECK (response_referral_status IN ('no_response', 'replied_no_referral', 'replied_with_referral')),
      applied BOOLEAN NOT NULL DEFAULT false,
      applied_date DATE,
      added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS job_tracker_entries_company_lower_idx
    ON job_tracker_entries ((LOWER(company)))
  `;
}

module.exports = {
  initDatabase,
};
