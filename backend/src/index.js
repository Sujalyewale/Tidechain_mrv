import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./config/db.js";

import projectRoutes from "./routes/projects.js";
import mintRoutes from "./routes/mint.js";
import pinRoutes from "./routes/pin.js";
import evidenceRoutes from "./routes/evidence.js";
import verifyRoutes from "./routes/verify.js"; // ✅ Add this
import creditRoutes from "./routes/credits.js";
import droneRoutes from "./routes/drone.js";
import buyerRoutes from "./routes/buyer.js";

dotenv.config();

const app = express();

app.use("/api/drone", droneRoutes);

app.use(express.json({limit: "100mb"}));
app.use(express.urlencoded({ limit: "100mb", extended: true }));
app.use(cors());
// Health check
app.get("/health", (req, res) => res.json({ status: "ok", message: "Backend running 🚀" }));

// --- MOUNT ROUTES ---
app.use("/api/projects", projectRoutes);
app.use("/api/mint", mintRoutes);
app.use("/api/pin", pinRoutes);
app.use("/api/projects", evidenceRoutes);
app.use("/api/verify", verifyRoutes); // ✅ Mount verify route
app.use("/api/credits", creditRoutes);
app.use("/api/buyers", buyerRoutes);


// Optional: List routes
function listRoutes(app) {
  if (!app._router) return;
  console.log("🛠 Available routes:");
  app._router.stack
    .filter((r) => r.route)
    .forEach((r) => {
      const path = r.route.path;
      const methods = Object.keys(r.route.methods).join(", ").toUpperCase();
      console.log(`   ${methods} ${path}`);
    });
}
listRoutes(app);

// Test DB connection
app.get("/db-test", async (req, res) => {
  try {
    const result = await db.raw("SELECT NOW()");
    res.json({ success: true, time: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
