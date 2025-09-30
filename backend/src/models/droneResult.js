
import db from "../config/db.js";

export async function saveDroneResult({ project_id, analysis_cid, biomass, survival_rate }) {
  try {
    const [result] = await db("drone_results")
      .insert({
        project_id,
        analysis_cid,
        biomass,
        survival_rate,
      })
      .returning("*");

    return { success: true, result };
  } catch (err) {
    console.error("❌ saveDroneResult error:", err);
    return { success: false, error: err.message };
  }
}
