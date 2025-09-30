// testDb.js
import dotenv from "dotenv";
dotenv.config();

import db from "./src/config/db.js";

async function testDB() {
  try {
    const [project] = await db("projects")
      .insert({
        name: "Test Project",
        description: "Testing DB insert",
        owner: "0x123",
        metadata: JSON.stringify({ test: "data" }),
        metadata_cid: "QmTest"
      })
      .returning("*");
    console.log("✅ DB insert success:", project);
  } catch (err) {
    console.error("❌ DB insert failed:", err);
  } finally {
    db.destroy();
  }
}

testDB();
