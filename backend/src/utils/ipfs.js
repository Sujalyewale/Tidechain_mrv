
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const PINATA_BASE_URL = "https://api.pinata.cloud/pinning";

// Pin JSON metadata to IPFS
export async function pinJSON(metadata) {
  try {
    const res = await axios.post(
      `${PINATA_BASE_URL}/pinJSONToIPFS`,
      metadata,
      {
        headers: {
          pinata_api_key: process.env.PINATA_API_KEY,
          pinata_secret_api_key: process.env.PINATA_API_SECRET,
        },
      }
    );
    return res.data.IpfsHash;
  } catch (err) {
    throw new Error("Pinata JSON upload failed: " + (err.response?.data?.error || err.message));
  }
}

// Pin local file to IPFS
export async function pinFile(filePath) {
  if (!fs.existsSync(filePath)) throw new Error(`File not found: ${filePath}`);

  try {
    const data = new FormData();
    data.append("file", fs.createReadStream(filePath));

    const res = await axios.post(`${PINATA_BASE_URL}/pinFileToIPFS`, data, {
      maxBodyLength: "Infinity",
      headers: {
        pinata_api_key: process.env.PINATA_API_KEY,
        pinata_secret_api_key: process.env.PINATA_API_SECRET,
        ...data.getHeaders(),
      },
    });

    return res.data.IpfsHash;
  } catch (err) {
    throw new Error("Pinata File upload failed: " + (err.response?.data?.error || err.message));
  }
}
