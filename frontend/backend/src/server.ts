import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Database } from './database';
import { 
  authenticateToken, 
  requireRole, 
  signJWT, 
  AuthRequest 
} from './middleware';
import {
  RegisterSchema,
  LoginSchema,
  CreateProjectSchema,
  UpdateProjectSchema,
  CreateTransactionSchema,
  CarbonCalculatorSchema,
  ApiResponse,
  JWTPayload,
  CarbonCalculationResult
} from './types';

const app = express();
const PORT = process.env.PORT || 3001;
const db = new Database();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Create uploads directory
const fs = require('fs');
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Validation middleware
const validate = (schema: any) => (req: any, res: any, next: any) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.errors?.[0]?.message || 'Validation failed' });
  }
};

// Routes

// Authentication
app.post('/api/auth/register', validate(RegisterSchema), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'User already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = await db.createUser(name, email, passwordHash, role);

    const payload: JWTPayload = { userId, email, role };
    const token = signJWT(payload);

    res.json({
      success: true,
      data: { token, user: { id: userId, name, email, role } }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Registration failed' });
  }
});

app.post('/api/auth/login', validate(LoginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await db.getUserByEmail(email);
    const passwordHash = await db.getUserPasswordHash(email);

    if (!user || !passwordHash || !(await bcrypt.compare(password, passwordHash))) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const payload: JWTPayload = { userId: user.id, email: user.email, role: user.role };
    const token = signJWT(payload);

    res.json({
      success: true,
      data: { token, user }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Login failed' });
  }
});

// NGO Routes
app.post('/api/projects', authenticateToken, requireRole('ngo'), validate(CreateProjectSchema), async (req: AuthRequest, res) => {
  try {
    const { name, land_size, location, description } = req.body;
    const projectId = await db.createProject(req.user!.userId, name, land_size, location, description);

    res.json({
      success: true,
      data: { id: projectId }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create project' });
  }
});

app.get('/api/projects/my', authenticateToken, requireRole('ngo'), async (req: AuthRequest, res) => {
  try {
    const projects = await db.getProjectsByNGO(req.user!.userId);
    res.json({ success: true, data: projects });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch projects' });
  }
});

app.post('/api/projects/:id/photos', authenticateToken, requireRole('ngo'), upload.single('photo'), async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(req.params.id);
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    // Verify project belongs to NGO
    const project = await db.getProjectById(projectId);
    if (!project || project.ngo_id !== req.user!.userId) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const photoUrl = `/uploads/${req.file.filename}`;
    const photoId = await db.addProjectPhoto(projectId, req.file.filename, photoUrl);

    res.json({
      success: true,
      data: { id: photoId, url: photoUrl, filename: req.file.filename }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to upload photo' });
  }
});

app.get('/api/projects/:id/photos', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const photos = await db.getProjectPhotos(projectId);
    res.json({ success: true, data: photos });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch photos' });
  }
});

// Admin Routes
app.get('/api/admin/projects', authenticateToken, requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const projects = await db.getAllProjects();
    res.json({ success: true, data: projects });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch projects' });
  }
});

app.put('/api/admin/projects/:id', authenticateToken, requireRole('admin'), validate(UpdateProjectSchema), async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const updates = req.body;

    const success = await db.updateProject(projectId, updates);
    if (!success) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    res.json({ success: true, data: { message: 'Project updated successfully' } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update project' });
  }
});

// Buyer Routes
app.get('/api/projects/verified', authenticateToken, requireRole('buyer'), async (req: AuthRequest, res) => {
  try {
    const projects = await db.getVerifiedProjects();
    res.json({ success: true, data: projects });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch projects' });
  }
});

app.post('/api/transactions', authenticateToken, requireRole('buyer'), validate(CreateTransactionSchema), async (req: AuthRequest, res) => {
  try {
    const { project_id, credits_purchased } = req.body;

    const project = await db.getProjectById(project_id);
    if (!project || project.status !== 'verified') {
      return res.status(404).json({ success: false, error: 'Project not found or not verified' });
    }

    const pricePerCredit = project.price_per_credit || 25;
    const totalAmount = credits_purchased * pricePerCredit;

    const transactionId = uuidv4();
    const certificateId = uuidv4();

    const success = await db.createTransaction(
      transactionId,
      req.user!.userId,
      project_id,
      credits_purchased,
      pricePerCredit,
      totalAmount,
      certificateId
    );

    if (!success) {
      return res.status(500).json({ success: false, error: 'Failed to create transaction' });
    }

    res.json({
      success: true,
      data: { 
        transactionId, 
        certificateId, 
        totalAmount,
        message: 'Transaction completed successfully' 
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Transaction failed' });
  }
});

app.get('/api/transactions/my', authenticateToken, requireRole('buyer'), async (req: AuthRequest, res) => {
  try {
    const transactions = await db.getTransactionsByBuyer(req.user!.userId);
    res.json({ success: true, data: transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch transactions' });
  }
});

app.get('/api/transactions/:id/certificate', async (req, res) => {
  try {
    const transactionId = req.params.id;
    const transaction = await db.getTransactionById(transactionId);
    
    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    const certificateHtml = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f8f9fa; }
        .certificate { background: white; padding: 60px; border: 8px solid #059669; border-radius: 20px; max-width: 800px; margin: 0 auto; }
        .header { text-align: center; margin-bottom: 40px; }
        .title { color: #059669; font-size: 36px; font-weight: bold; margin-bottom: 10px; }
        .subtitle { color: #6B7280; font-size: 18px; }
        .content { margin: 40px 0; }
        .field { margin: 15px 0; font-size: 16px; }
        .label { font-weight: bold; color: #374151; }
        .value { color: #059669; font-weight: bold; }
        .signature { margin-top: 60px; text-align: center; }
        .signature-line { border-top: 2px solid #059669; width: 300px; margin: 20px auto 10px; }
        .date { text-align: right; margin-top: 40px; color: #6B7280; }
    </style>
</head>
<body>
    <div class="certificate">
        <div class="header">
            <div class="title">TideChain</div>
            <div class="subtitle">Certificate of Carbon Credit Purchase</div>
        </div>
        
        <div class="content">
            <div class="field">
                <span class="label">Certificate ID:</span> 
                <span class="value">${transaction.certificate_id}</span>
            </div>
            <div class="field">
                <span class="label">Project Name:</span> 
                <span class="value">${transaction.project_name}</span>
            </div>
            <div class="field">
                <span class="label">Land Size:</span> 
                <span class="value">${transaction.land_size} acres</span>
            </div>
            <div class="field">
                <span class="label">Location:</span> 
                <span class="value">${transaction.location}</span>
            </div>
            <div class="field">
                <span class="label">Buyer Name:</span> 
                <span class="value">${transaction.buyer_name}</span>
            </div>
            <div class="field">
                <span class="label">Credits Purchased:</span> 
                <span class="value">${transaction.credits_purchased} tons CO₂</span>
            </div>
            <div class="field">
                <span class="label">Price per Credit:</span> 
                <span class="value">$${transaction.price_per_credit}</span>
            </div>
            <div class="field">
                <span class="label">Total Amount:</span> 
                <span class="value">$${transaction.total_amount}</span>
            </div>
            <div class="field">
                <span class="label">Purchase Date:</span> 
                <span class="value">${new Date(transaction.created_at).toLocaleDateString()}</span>
            </div>
        </div>
        
        <div class="signature">
            <div class="signature-line"></div>
            <div>Certified by TideChain Admin</div>
        </div>
        
        <div class="date">
            Generated on ${new Date().toLocaleDateString()}
        </div>
    </div>
</body>
</html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(certificateHtml);
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to generate certificate' });
  }
});

// Carbon Calculator
app.post('/api/calculator/emissions', validate(CarbonCalculatorSchema), async (req, res) => {
  try {
    const { electricity, fuel, flight_km, car_km, waste } = req.body;

    // Emission factors (kg CO₂)
    const factors = {
      electricity: 0.92, // kg CO₂ per kWh
      fuel: 2.68, // kg CO₂ per liter (diesel)
      flight: 0.255, // kg CO₂ per km
      car: 0.21, // kg CO₂ per km
      waste: 1000 // kg CO₂ per ton
    };

    const emissions = {
      electricity_emissions: (electricity || 0) * factors.electricity,
      fuel_emissions: (fuel || 0) * factors.fuel,
      flight_emissions: (flight_km || 0) * factors.flight,
      car_emissions: (car_km || 0) * factors.car,
      waste_emissions: (waste || 0) * factors.waste
    };

    const total_emissions = Object.values(emissions).reduce((sum, value) => sum + value, 0);
    const total_emissions_tons = total_emissions / 1000; // Convert to tons
    const suggested_credits = Math.ceil(total_emissions_tons);

    const result: CarbonCalculationResult = {
      ...emissions,
      total_emissions: total_emissions_tons,
      suggested_credits
    };

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Calculation failed' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'TideChain API is running' });
});

// Error handling middleware
app.use((error: any, req: any, res: any, next: any) => {
  console.error(error.stack);
  res.status(500).json({ success: false, error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`TideChain API server running on port ${PORT}`);
});

export default app;
