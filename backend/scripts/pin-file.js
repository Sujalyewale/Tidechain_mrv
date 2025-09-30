// backend/scripts/pin-json.js
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import PinataSDK from "@pinata/sdk";

dotenv.config();

const pinata = new PinataSDK(process.env.PINATA_API_KEY, process.env.PINATA_API_SECRET);

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: node scripts/pin-json.js <path/to/json>");
  process.exit(1);
}

try {
  const raw = fs.readFileSync(filePath, "utf8");
  const json = JSON.parse(raw);
  const name = path.basename(filePath);

  pinata.pinJSONToIPFS(json, {
    pinataMetadata: { name },
    pinataOptions: { cidVersion: 1 }
  })
    .then(result => console.log("✅ Pinned metadata:", result))
    .catch(err => {
      console.error("❌ Pin failed:", err);
      process.exit(1);
    });
} catch (err) {
  console.error("❌ Read/parse error:", err.message);
  process.exit(1);
}
