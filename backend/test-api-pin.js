import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const BASE_URL = "http://localhost:5000/api/pin";

async function testPinAPI() {
  try {
    // JSON pin
    const jsonRes = await axios.post(`${BASE_URL}/pin-json`, {
      name: "Test Project",
      description: "Testing IPFS JSON pin",
      owner: "Sujal"
    });
    console.log("✅ JSON pinned! CID:", jsonRes.data.cid);
  } catch (err) {
    console.error("❌ JSON pin error:", err.response?.data || err.message);
  }

  try {
    // File pin with FormData
    const form = new FormData();
    form.append("file", fs.createReadStream("./test.txt"));

    const fileRes = await axios.post(`${BASE_URL}/pin-file`, form, {
      headers: form.getHeaders()
    });
    console.log("✅ File pinned! CID:", fileRes.data.cid);
  } catch (err) {
    console.error("❌ File pin error:", err.response?.data || err.message);
  }
}

testPinAPI();
