import dotenv from "dotenv";
import PinataSDK from "@pinata/sdk";

dotenv.config();

// Read API key/secret from env
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_API_SECRET = process.env.PINATA_API_SECRET;

if (!PINATA_API_KEY || !PINATA_API_SECRET) {
  console.error("❌ Pinata credentials missing in .env!");
  process.exit(1);
}

// Initialize Pinata
const pinata = new PinataSDK(PINATA_API_KEY, PINATA_API_SECRET);

async function test() {
  try {
    const response = await pinata.pinJSONToIPFS({ test: "hello" });
    console.log("✅ Pinata CID:", response.IpfsHash);
  } catch (err) {
    console.error("❌ Pinata error:", err.message || err);
  }
}

test();
