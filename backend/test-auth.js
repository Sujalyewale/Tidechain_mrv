import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

async function testAuth() {
  try {
    const res = await axios.get("https://api.pinata.cloud/data/testAuthentication", {
      headers: {
        Authorization: `Bearer ${process.env.PINATA_JWT}`,
      },
    });
    console.log("Auth success ✅", res.data);
  } catch (err) {
    console.error("Auth failed ❌", err.response?.data || err.message);
  }
}

testAuth();
