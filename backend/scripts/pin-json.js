// backend/scripts/pin-json.js
import PinataSDK from "@pinata/sdk";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
dotenv.config();

const pinata = new PinataSDK(process.env.PINATA_API_KEY, process.env.PINATA_API_SECRET);

const jsonPath = process.argv[2];
if (!jsonPath) {
  console.error("Usage: node pin-json.js <path-to-json>");
  process.exit(1);
}

(async () => {
  try {
    const raw = fs.readFileSync(path.resolve(jsonPath), "utf8");
    const json = JSON.parse(raw);
    const result = await pinata.pinJSONToIPFS(json, {
      pinataMetadata: { name: path.basename(jsonPath) },
    });
    console.log("Pinned JSON result:", result);
    console.log("METADATA_CID:", result.IpfsHash);
  } catch (err) {
    console.error("Pin JSON failed:", err);
    process.exit(1);
  }
})();
