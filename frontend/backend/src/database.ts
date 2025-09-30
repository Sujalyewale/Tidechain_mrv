import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import { UserType, ProjectType } from './types';

export class Database {
  private db: sqlite3.Database;

  constructor(dbPath: string = './tidechain.db') {
    this.db = new sqlite3.Database(dbPath);
    this.initialize();
  }

  private async initialize() {
    await this.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('ngo', 'admin', 'buyer')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ngo_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        land_size REAL NOT NULL,
        location TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
        price_per_credit REAL DEFAULT 25,
        total_credits INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS project_photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        filename TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects (id)
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        buyer_id INTEGER NOT NULL,
        project_id INTEGER NOT NULL,
        credits_purchased REAL NOT NULL,
        price_per_credit REAL NOT NULL,
        total_amount REAL NOT NULL,
        certificate_id TEXT NOT NULL UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (buyer_id) REFERENCES users (id),
        FOREIGN KEY (project_id) REFERENCES projects (id)
      )
    `);

    // Create admin user if not exists
    const admin = await this.get('SELECT * FROM users WHERE email = ?', ['admin@tidechain.com']);
    if (!admin) {
      const bcrypt = require('bcryptjs');
      const passwordHash = await bcrypt.hash('admin123', 10);
      await this.run(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['TideChain Admin', 'admin@tidechain.com', passwordHash, 'admin']
      );
    }
  }

  private run(sql: string, params: any[] = []): Promise<sqlite3.RunResult> {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve(this);
      });
    });
  }

  private get(sql: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  private all(sql: string, params: any[] = []): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // User methods
  async createUser(name: string, email: string, passwordHash: string, role: 'ngo' | 'admin' | 'buyer'): Promise<number> {
    const result = await this.run(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, role]
    );
    return result.lastID!;
  }

  async getUserByEmail(email: string): Promise<UserType | null> {
    return await this.get(
      'SELECT id, name, email, role, created_at FROM users WHERE email = ?',
      [email]
    );
  }

  async getUserById(id: number): Promise<UserType | null> {
    return await this.get(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [id]
    );
  }

  async getUserPasswordHash(email: string): Promise<string | null> {
    const result = await this.get('SELECT password_hash FROM users WHERE email = ?', [email]);
    return result?.password_hash || null;
  }

  // Project methods
  async createProject(ngoId: number, name: string, landSize: number, location: string, description?: string): Promise<number> {
    const result = await this.run(
      'INSERT INTO projects (ngo_id, name, land_size, location, description, total_credits) VALUES (?, ?, ?, ?, ?, ?)',
      [ngoId, name, landSize, location, description || null, Math.round(landSize * 25)]
    );
    return result.lastID!;
  }

  async getProjectsByNGO(ngoId: number): Promise<ProjectType[]> {
    return await this.all(
      'SELECT * FROM projects WHERE ngo_id = ? ORDER BY created_at DESC',
      [ngoId]
    );
  }

  async getAllProjects(): Promise<ProjectType[]> {
    return await this.all('SELECT * FROM projects ORDER BY created_at DESC');
  }

  async getVerifiedProjects(): Promise<ProjectType[]> {
    return await this.all(
      'SELECT * FROM projects WHERE status = "verified" ORDER BY created_at DESC'
    );
  }

  async getProjectById(id: number): Promise<ProjectType | null> {
    return await this.get('SELECT * FROM projects WHERE id = ?', [id]);
  }

  async updateProject(id: number, updates: { status?: string; price_per_credit?: number; total_credits?: number }): Promise<boolean> {
    const fields = [];
    const values = [];
    
    if (updates.status) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.price_per_credit) {
      fields.push('price_per_credit = ?');
      values.push(updates.price_per_credit);
    }
    if (updates.total_credits) {
      fields.push('total_credits = ?');
      values.push(updates.total_credits);
    }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const result = await this.run(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    return result.changes! > 0;
  }

  // Photo methods
  async addProjectPhoto(projectId: number, filename: string, url: string): Promise<number> {
    const result = await this.run(
      'INSERT INTO project_photos (project_id, filename, url) VALUES (?, ?, ?)',
      [projectId, filename, url]
    );
    return result.lastID!;
  }

  async getProjectPhotos(projectId: number): Promise<any[]> {
    return await this.all(
      'SELECT * FROM project_photos WHERE project_id = ? ORDER BY created_at DESC',
      [projectId]
    );
  }

  // Transaction methods
  async createTransaction(
    id: string,
    buyerId: number,
    projectId: number,
    creditsPurchased: number,
    pricePerCredit: number,
    totalAmount: number,
    certificateId: string
  ): Promise<boolean> {
    const result = await this.run(
      'INSERT INTO transactions (id, buyer_id, project_id, credits_purchased, price_per_credit, total_amount, certificate_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, buyerId, projectId, creditsPurchased, pricePerCredit, totalAmount, certificateId]
    );
    return result.changes! > 0;
  }

  async getTransactionsByBuyer(buyerId: number): Promise<any[]> {
    return await this.all(`
      SELECT t.*, p.name as project_name, p.location, u.name as ngo_name
      FROM transactions t
      JOIN projects p ON t.project_id = p.id
      JOIN users u ON p.ngo_id = u.id
      WHERE t.buyer_id = ?
      ORDER BY t.created_at DESC
    `, [buyerId]);
  }

  async getTransactionById(id: string): Promise<any | null> {
    return await this.get(`
      SELECT t.*, p.name as project_name, p.location, p.land_size, u.name as ngo_name, b.name as buyer_name
      FROM transactions t
      JOIN projects p ON t.project_id = p.id
      JOIN users u ON p.ngo_id = u.id
      JOIN users b ON t.buyer_id = b.id
      WHERE t.id = ?
    `, [id]);
  }

  close(): void {
    this.db.close();
  }
}
