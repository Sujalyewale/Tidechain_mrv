// src/utils/pinata.js
import axios from "axios";
import fs from "fs";
import FormData from "form-data"; // ✅ Node.js form-data

export const pinFileToIPFS = async (filePath) => {
  try {
    const url = `https://api.pinata.cloud/pinning/pinFileToIPFS`;

    const data = new FormData();
    data.append("file", fs.createReadStream(filePath));

    const res = await axios.post(url, data, {
      maxBodyLength: Infinity,
      headers: {
        ...data.getHeaders(), // ✅ Important: attach correct Content-Type
        pinata_api_key: process.env.PINATA_API_KEY,
        pinata_secret_api_key: process.env.PINATA_API_SECRET,
      },
    });

    return res.data;
  } catch (err) {
    console.error("Pinata upload error:", err.response?.data || err.message);
    return { error: err.response?.data || err.message };
  }
};
