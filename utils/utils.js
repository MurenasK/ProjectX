// utils/utils.js

// Returns a timestamp like 2025-01-12T14:55:00Z
export function getCurrentTimestamp() {
  return new Date().toISOString();
}

// Returns participants modified in the last N minutes
export function getRecentUpdates(participants, minutes = 10) {
  const cutoff = Date.now() - minutes * 60 * 1000;

  return participants.filter(p => {
    if (!p.LAST_MODIFIED) return false;
    return new Date(p.LAST_MODIFIED).getTime() >= cutoff;
  });
}

// Generic POST sender
export async function sendData(url, data) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) throw new Error(`Server error: ${response.status}`);

    return await response.json();
  } catch (err) {
    console.error("sendData error:", err);
    throw err;
  }
}
