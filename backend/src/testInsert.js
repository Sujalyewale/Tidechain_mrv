// backend/src/testInsert.js
import db from "./config/db.js";

const test = async () => {
  try {
    const res = await db("projects")
      .insert({
        name: "Direct Test",
        metadata: JSON.stringify({ a: 1 }),
        metadata_cid: "QmTESTCID123",
        description: "Check DB insert",
        owner: "0xabc",
      })
      .returning(["id", "metadata_cid"]);
    console.log("Inserted:", res);
  } catch (err) {
    console.error("❌ DB insert failed:", err);
  } finally {
    process.exit();
  }
};

test();
