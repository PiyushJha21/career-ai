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

    const existing: any = await db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = crypto.randomUUID();

    await db.prepare(`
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

    const user: any = await db.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?').get(email.toLowerCase());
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
  const DEMO_EMAIL = 'piyush@example.com';
  const DEMO_NAME = 'Piyush Kumar Jha';
  const DEMO_PASSWORD = 'Password123!';

  try {
    // 1. Check DB connectivity first with a lightweight query
    let user: any = null;
    try {
      user = await db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(DEMO_EMAIL);
    } catch (dbErr: any) {
      console.error('[demo-login] Database connection error:', dbErr.message);
      return res.status(503).json({
        error: 'Database is temporarily unavailable. Please ensure the PostgreSQL service is running and try again.',
        code: 'DB_UNAVAILABLE',
        detail: process.env.NODE_ENV !== 'production' ? dbErr.message : undefined,
      });
    }

    // 2. Auto-create demo account if missing (safe, idempotent)
    if (!user) {
      console.log('[demo-login] Demo user not found — creating it now...');
      try {
        const userId = crypto.randomUUID();
        const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
        await db.prepare(`
          INSERT INTO users (id, name, email, password_hash)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(email) DO UPDATE SET
            name = excluded.name,
            password_hash = excluded.password_hash
        `).run(userId, DEMO_NAME, DEMO_EMAIL, passwordHash);
        user = await db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(DEMO_EMAIL);
        console.log('[demo-login] Demo user created successfully:', user?.id);
      } catch (createErr: any) {
        console.error('[demo-login] Failed to auto-create demo user:', createErr.message);
        return res.status(503).json({
          error: 'Demo account could not be initialized. The database may be unavailable or not yet set up.',
          code: 'DEMO_INIT_FAILED',
          detail: process.env.NODE_ENV !== 'production' ? createErr.message : undefined,
        });
      }
    }

    if (!user) {
      return res.status(404).json({ error: 'Demo user could not be located or created.' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Logged in as Demo User (Piyush Kumar Jha)',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error: any) {
    console.error('[demo-login] Unexpected error:', error);
    return res.status(500).json({ error: 'Demo login failed. Please try again.' });
  }
}

export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const user: any = await db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let education: any[] = await db.prepare('SELECT * FROM educations WHERE user_id = ?').all(userId);
    // Fallback to latest parsed resume education if educations table has no entries for this user
    if (education.length === 0) {
      const latestResume: any = await db.prepare(`
        SELECT parsed_data FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1
      `).get(userId);
      if (latestResume?.parsed_data) {
        try {
          const parsed = JSON.parse(latestResume.parsed_data);
          if (Array.isArray(parsed.education) && parsed.education.length > 0) {
            education = parsed.education.map((item: any) => ({
              id: item.id || crypto.randomUUID(),
              user_id: userId,
              institution: item.institution || '',
              degree: item.degree || 'Bachelor of Technology (B.Tech)',
              field: item.field || 'Computer Science & Engineering',
            }));
          }
        } catch {
          // ignore error
        }
      }
    }
    const experience: any[] = await db.prepare('SELECT * FROM experiences WHERE user_id = ?').all(userId);
    const projects: any[] = await db.prepare('SELECT * FROM projects WHERE user_id = ?').all(userId);
    const userSkills: any[] = await db.prepare(`
      SELECT s.id, s.name, s.category, s.difficulty, us.proficiency, us.confidence, us.evidence_source
      FROM user_skills us
      JOIN skills s ON us.skill_id = s.id
      WHERE us.user_id = ?
    `).all(userId);
    const githubProfile: any = await db.prepare('SELECT * FROM github_profiles WHERE user_id = ?').get(userId);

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

export async function updateEducation(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { institution, degree, field, startYear, endYear, grade } = req.body;
    if (!institution || typeof institution !== 'string' || institution.trim().length === 0) {
      return res.status(400).json({ error: 'Institution name is required' });
    }

    await db.prepare('DELETE FROM educations WHERE user_id = ?').run(userId);
    const insertEdu = db.prepare(`
      INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year, grade)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    await insertEdu.run(
      crypto.randomUUID(),
      userId,
      institution.trim(),
      degree?.trim() || 'Bachelor of Technology (B.Tech)',
      field?.trim() || 'Computer Science & Engineering',
      startYear || null,
      endYear || null,
      grade?.trim() || null
    );

    const education = await db.prepare('SELECT * FROM educations WHERE user_id = ?').all(userId);
    return res.json({ message: 'Education updated successfully', education });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to update education' });
  }
}
