import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";
dotenv.config();

// Provider
const provider = new ethers.JsonRpcProvider(process.env.LOCAL_RPC_URL);

// Signer
const signer = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// Load ABIs
const registryABI = JSON.parse(fs.readFileSync("./artifacts/contracts/Registry.sol/Registry.json")).abi;
const creditTokenABI = JSON.parse(fs.readFileSync("./artifacts/contracts/CreditToken.sol/CreditToken.json")).abi;

// Addresses
const registryAddress = process.env.REGISTRY_ADDRESS;
const creditTokenAddress = process.env.CREDIT_TOKEN_ADDRESS;

// Contract instances
export const Registry = new ethers.Contract(registryAddress, registryABI, signer);
export const CreditToken = new ethers.Contract(creditTokenAddress, creditTokenABI, signer);
