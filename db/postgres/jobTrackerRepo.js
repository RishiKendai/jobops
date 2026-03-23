const { randomUUID } = require("crypto");
const { sql } = require("./client");

function normalizeCompany(company) {
  return String(company || "").trim().toLowerCase();
}

async function getAllEntries() {
  return sql`
    SELECT *
    FROM job_tracker_entries
    ORDER BY added_at DESC
  `;
}

async function getEntryByCompany(company) {
  const key = normalizeCompany(company);
  if (!key) return null;
  const [entry] = await sql`
    SELECT * FROM job_tracker_entries WHERE LOWER(company) = ${key} LIMIT 1
  `;
  return entry || null;
}

async function getEntryById(id) {
  const [entry] = await sql`
    SELECT * FROM job_tracker_entries WHERE id = ${id}::uuid LIMIT 1
  `;
  return entry || null;
}

async function upsertEntry(incomingEntry) {
  const incoming = incomingEntry || {};
  const nowIso = new Date().toISOString();

  const company = String(incoming.company || "").trim();
  const companyKey = normalizeCompany(company);
  if (!companyKey) throw new Error("Company is required.");

  const incomingId = incoming.id || null;
  const existingById = incomingId ? await getEntryById(incomingId) : null;
  const existingByCompany = await getEntryByCompany(company);

  if (incomingId && existingByCompany && existingByCompany.id !== incomingId) {
    throw new Error("Another entry already exists with this company name.");
  }

  const existing = existingById || existingByCompany || null;
  const targetId = incomingId || (existingByCompany && existingByCompany.id) || randomUUID();
  const addedAt = existing && existing.added_at ? existing.added_at : nowIso;
  const createdAt = existing && existing.created_at ? existing.created_at : nowIso;

  const [saved] = await sql`
    INSERT INTO job_tracker_entries (
      id, company, fit_status, package_range, referral_contact,
      messaged, messaged_date, response_referral_status, applied, applied_date,
      added_at, created_at, updated_at
    ) VALUES (
      ${targetId}::uuid,
      ${company},
      ${incoming.fit_status || "medium"},
      ${incoming.package_range || ""},
      ${incoming.referral_contact || ""},
      ${Boolean(incoming.messaged)},
      ${incoming.messaged_date || null}::date,
      ${incoming.response_referral_status || "no_response"},
      ${Boolean(incoming.applied)},
      ${incoming.applied_date || null}::date,
      ${addedAt}::timestamptz,
      ${createdAt}::timestamptz,
      ${nowIso}::timestamptz
    )
    ON CONFLICT (id) DO UPDATE SET
      company = EXCLUDED.company,
      fit_status = EXCLUDED.fit_status,
      package_range = EXCLUDED.package_range,
      referral_contact = EXCLUDED.referral_contact,
      messaged = EXCLUDED.messaged,
      messaged_date = EXCLUDED.messaged_date,
      response_referral_status = EXCLUDED.response_referral_status,
      applied = EXCLUDED.applied,
      applied_date = EXCLUDED.applied_date,
      added_at = EXCLUDED.added_at,
      created_at = EXCLUDED.created_at,
      updated_at = EXCLUDED.updated_at
    RETURNING *
  `;

  return saved;
}

async function deleteEntryById(id) {
  const rows = await sql`
    DELETE FROM job_tracker_entries WHERE id = ${id}::uuid RETURNING id
  `;
  return rows.length > 0;
}

async function clearAllEntries() {
  await sql`DELETE FROM job_tracker_entries`;
}

module.exports = {
  getAllEntries,
  getEntryByCompany,
  getEntryById,
  upsertEntry,
  deleteEntryById,
  clearAllEntries,
};
