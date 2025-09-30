import db from "../config/db.js";

// ---------------- CREATE CREDIT ----------------
export async function createCredit({ project_id, amount }) {
  try {
    if (!project_id || amount === undefined) {
      throw new Error("project_id and amount are required");
    }

    const [credit] = await db("credits")
      .insert({
        project_id,
        amount,
      })
      .returning(["id", "project_id", "amount", "created_at", "updated_at"]);

    return { success: true, credit };
  } catch (err) {
    console.error("❌ createCredit error:", err);
    return { success: false, error: err.message };
  }
}

// ---------------- GET CREDITS BY PROJECT ----------------
export async function getCreditsByProject(project_id) {
  try {
    const credits = await db("credits")
      .select(["id", "project_id", "amount", "created_at", "updated_at"])
      .where({ project_id })
      .orderBy("created_at", "desc");

    return { success: true, credits };
  } catch (err) {
    console.error("❌ getCreditsByProject error:", err);
    return { success: false, error: err.message };
  }
}
