(function initApiBackedJobDB() {
  const API_BASE = "/api/db";

  async function request(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
      },
      ...options,
    });

    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && body.error ? body.error : "Unknown server error";
      throw new Error(message);
    }
    return body;
  }

  async function getAll() {
    const data = await request("");
    return data.entries || [];
  }

  async function getByCompany(company) {
    const key = encodeURIComponent(String(company || "").trim().toLowerCase());
    if (!key) return null;
    const data = await request(`/company/${key}`);
    return data.entry || null;
  }

  async function getById(id) {
    const safeId = encodeURIComponent(String(id || "").trim());
    if (!safeId) return null;
    const data = await request(`/id/${safeId}`);
    return data.entry || null;
  }

  async function upsert(entry) {
    const data = await request("/upsert", {
      method: "POST",
      body: JSON.stringify({ entry }),
    });
    return data.entry;
  }

  async function removeById(id) {
    const safeId = encodeURIComponent(String(id || "").trim());
    if (!safeId) return false;
    const data = await request(`/id/${safeId}`, {
      method: "DELETE",
    });
    return Boolean(data.deleted);
  }

  async function clear() {
    await request("/clear", { method: "POST" });
  }

  window.JobDB = {
    getAll,
    getByCompany,
    getById,
    upsert,
    removeById,
    clear,
  };
})();
