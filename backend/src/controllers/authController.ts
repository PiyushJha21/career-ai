import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import crypto from 'crypto';
import { AuthRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'ai-career-intelligence-super-secret-jwt-key-2026';

export async function register(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const existing: any = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = crypto.randomUUID();

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash)
      VALUES (?, ?, ?, ?)
    `).run(userId, name, email.toLowerCase(), passwordHash);

    const token = jwt.sign({ userId, email: email.toLowerCase(), name }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: { id: userId, name, email: email.toLowerCase() },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Registration failed' });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user: any = db.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ userId: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Login failed' });
  }
}

export async function demoLogin(req: Request, res: Response) {
  try {
    const user: any = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get('piyush@example.com');
    if (!user) {
      return res.status(404).json({ error: 'Demo user not seeded yet' });
    }

    const token = jwt.sign({ userId: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      message: 'Logged in as Demo User (Piyush Kumar Jha)',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Demo login failed' });
  }
}

export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const user: any = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const education: any[] = db.prepare('SELECT * FROM educations WHERE user_id = ?').all(userId);
    const experience: any[] = db.prepare('SELECT * FROM experiences WHERE user_id = ?').all(userId);
    const projects: any[] = db.prepare('SELECT * FROM projects WHERE user_id = ?').all(userId);
    const userSkills: any[] = db.prepare(`
      SELECT s.id, s.name, s.category, s.difficulty, us.proficiency, us.confidence, us.evidence_source
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = ?
    `).all(userId);
    const githubProfile: any = db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(userId);

    return res.json({
      user,
      education,
      experience,
      projects,
      skills: userSkills,
      githubProfile: githubProfile ? {
        ...githubProfile,
        topLanguages: JSON.parse(githubProfile.top_languages || '{}'),
      } : null,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch profile' });
  }
}
