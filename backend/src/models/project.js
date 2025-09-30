import dotenv from "dotenv"; 
dotenv.config();

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ethers } from "ethers";
import PinataSDK from "@pinata/sdk";
import db from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Load contract JSONs ---
let RegistryJSON = null;
let CreditTokenJSON = null;

try {
  const registryPath = path.resolve(
    __dirname,
    "../../../blockchain-bluecarbon/artifacts/contracts/Registry.sol/Registry.json"
  );
  const registryRaw = fs.readFileSync(registryPath, "utf8");
  RegistryJSON = JSON.parse(registryRaw);
  console.log("✅ Loaded Registry ABI:", registryPath);
} catch (e) {
  console.warn("⚠️ Could not load Registry ABI (blockchain actions skipped).");
}

try {
  const creditPath = path.resolve(
    __dirname,
    "../../../blockchain-bluecarbon/artifacts/contracts/CreditToken.sol/CreditToken.json"
  );
  const creditRaw = fs.readFileSync(creditPath, "utf8");
  CreditTokenJSON = JSON.parse(creditRaw);
  console.log("✅ Loaded CreditToken ABI:", creditPath);
} catch (e) {
  console.warn("⚠️ Could not load CreditToken ABI (minting skipped).");
}

// --- Pinata (optional) ---
let pinata = null;
if (process.env.PINATA_API_KEY && process.env.PINATA_API_SECRET) {
  pinata = new PinataSDK(process.env.PINATA_API_KEY, process.env.PINATA_API_SECRET);
  console.log("✅ Pinata SDK initialized");
} else {
  console.warn("⚠️ Pinata SDK not initialized, missing env variables");
}

// --- Ethers provider & signer ---
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");
let signer = null;
if (process.env.PRIVATE_KEY) {
  try {
    signer = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    console.log("✅ Ethers signer initialized");
  } catch (e) {
    console.warn("⚠️ Could not create signer from PRIVATE_KEY:", e.message);
    signer = null;
  }
}

// Registry contract instance
let registryContract = null;
if (RegistryJSON && process.env.REGISTRY_ADDRESS && signer) {
  try {
    registryContract = new ethers.Contract(process.env.REGISTRY_ADDRESS, RegistryJSON.abi, signer);
    console.log("✅ Registry contract instance created");
  } catch (e) {
    console.warn("⚠️ Failed to create Registry contract instance:", e.message);
  }
}

// ----- Helper: safe parse JSON -----
function safeParseJSON(str) {
  try {
    return typeof str === "string" ? JSON.parse(str) : str;
  } catch {
    return str;
  }
}

// ---------------- CREATE PROJECT ----------------
export async function createProject({ name, description, owner }) {
  try {
    if (!name || !owner) throw new Error("name and owner are required");

    // 🔍 Debug: log raw owner
    console.log("RAW owner from request:", owner, " | type:", typeof owner);

    // ✅ Normalize input (remove spaces, quotes, newlines)
    owner = String(owner).trim().replace(/['"\r\n]+/g, "");

    console.log("SANITIZED owner:", owner);

    // ✅ Only check with isAddress (NO getAddress)
    if (!ethers.isAddress(owner)) {
      console.warn("⚠️ Not a valid address format:", owner);
      // fallback to env beneficiary instead of throwing
      if (process.env.BENEFICIARY_ADDRESS && ethers.isAddress(process.env.BENEFICIARY_ADDRESS)) {
        owner = process.env.BENEFICIARY_ADDRESS;
        console.log("👉 Using fallback BENEFICIARY_ADDRESS:", owner);
      } else {
        throw new Error("Project owner is not a valid Ethereum address: " + owner);
      }
    }

    // 1) Pin metadata to IPFS
    const metadataObj = { name, description: description || "", owner };
    let metadataCid = null;

    if (pinata) {
      try {
        const pinResponse = await pinata.pinJSONToIPFS(metadataObj);
        if (pinResponse && pinResponse.IpfsHash) {
          metadataCid = pinResponse.IpfsHash;
          console.log("✅ IPFS CID:", metadataCid);
        } else {
          console.warn("⚠️ Pinata returned unexpected response:", pinResponse);
        }
      } catch (err) {
        console.error("❌ Pinata pinJSONToIPFS failed:", err.message || err);
      }
    }

    if (!metadataCid) {
      throw new Error("Metadata CID is null. Pinata pin failed.");
    }

    // 2) Insert into DB
    const [project] = await db("projects")
      .insert({
        name,
        metadata: JSON.stringify(metadataObj),
        metadata_cid: metadataCid,
        description: description || null,
        owner,
      })
      .returning([
        "id", "name", "metadata", "metadata_cid",
        "created_at", "updated_at", "description", "owner"
      ]);

    console.log("✅ Project inserted into DB, id:", project.id);

    // 3) Register project on-chain
    let blockchain = null;
    if (registryContract && signer) {
      try {
        const regTx = await registryContract.registerProject(
          project.id.toString(),
          owner,
          metadataCid
        );
        await regTx.wait();
        blockchain = { regTx: regTx.hash };
        console.log("✅ Project registered on-chain:", regTx.hash);
      } catch (err) {
        console.warn("⚠️ Blockchain registerProject failed:", err.message);
      }
    }

    return { success: true, project, blockchain };

  } catch (err) {
    console.error("❌ createProject error:", err);
    return { success: false, error: err.message };
  }
}


// ---------------- GET ALL PROJECTS ----------------
export async function getAllProjects() {
  try {
    const rows = await db("projects")
      .select(["id", "name", "metadata", "metadata_cid", "created_at", "updated_at", "description", "owner"])
      .orderBy("id", "desc");

    const projects = rows.map((r) => ({ ...r, metadata: safeParseJSON(r.metadata) }));
    return { success: true, projects };
  } catch (err) {
    console.error("❌ getAllProjects error:", err);
    return { success: false, error: err.message };
  }
}

// ---------------- GET PROJECT BY ID ----------------
export async function getProjectById(id) {
  try {
    const row = await db("projects")
      .select(["id", "name", "metadata", "metadata_cid", "created_at", "updated_at", "description", "owner"])
      .where({ id })
      .first();

    if (!row) return { success: false, error: "Project not found" };
    row.metadata = safeParseJSON(row.metadata);
    return { success: true, project: row };
  } catch (err) {
    console.error("❌ getProjectById error:", err);
    return { success: false, error: err.message };
  }
}
