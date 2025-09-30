// testPin.js
import dotenv from "dotenv";
dotenv.config();

import { pinJSON } from "./src/utils/ipfs.js";

async function testPin() {
  try {
    const cid = await pinJSON({ test: "hello" });
    console.log("✅ IPFS CID:", cid);
  } catch (err) {
    console.error("❌ IPFS pin failed:", err);
  }
}

testPin();

    

// you can remove this  and text.txt   !!!!!!