import express from "express";
import { createProject, getAllProjects, getProjectById } from "../models/project.js";

const router = express.Router();

// POST /api/projects
router.post("/", async (req, res) => {
  try {
    // Make sure req.body exists
    if (!req.body) {
      return res.status(400).json({ success: false, error: "Request body is missing" });
    }

    const { name, description, owner } = req.body;

    if (!name || !owner) {
      return res.status(400).json({ success: false, error: "name and owner required" });
    }

    // Call createProject 
    const result = await createProject({ name, description, owner });
    return res.status(result.success ? 201 : 500).json(result);

  } catch (err) {
    console.error("POST /api/projects error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/projects
router.get("/", async (req, res) => {
  const result = await getAllProjects();
  return res.status(result.success ? 200 : 500).json(result);
});

// GET /api/projects/:id
router.get("/:id", async (req, res) => {
  const result = await getProjectById(req.params.id);
  return res.status(result.success ? 200 : 404).json(result);
});

export default router;