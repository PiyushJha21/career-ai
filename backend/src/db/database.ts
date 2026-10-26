import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(__dirname, '../../dev.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(dbPath);

// Enable foreign keys and WAL mode for high performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_size INTEGER DEFAULT 0,
      mime_type TEXT DEFAULT 'text/plain',
      extracted_text TEXT NOT NULL,
      parsed_data TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS educations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      institution TEXT NOT NULL,
      degree TEXT NOT NULL,
      field TEXT NOT NULL,
      start_year INTEGER,
      end_year INTEGER,
      grade TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS experiences (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      description TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      is_current INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      technologies TEXT NOT NULL,
      github_url TEXT,
      live_url TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      aliases TEXT NOT NULL,
      difficulty TEXT DEFAULT 'Intermediate',
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS user_skills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      proficiency INTEGER DEFAULT 3,
      confidence REAL DEFAULT 0.8,
      evidence_source TEXT DEFAULT 'manual',
      UNIQUE(user_id, skill_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      domain TEXT DEFAULT 'Software Engineering',
      salary_range TEXT,
      is_seed_demo INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS job_skills (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      required INTEGER DEFAULT 1,
      importance_weight REAL DEFAULT 1.0,
      UNIQUE(job_id, skill_id),
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skill_relationships (
      id TEXT PRIMARY KEY,
      source_skill_id TEXT NOT NULL,
      target_skill_id TEXT NOT NULL,
      relationship_type TEXT NOT NULL,
      strength REAL DEFAULT 0.8,
      UNIQUE(source_skill_id, target_skill_id, relationship_type),
      FOREIGN KEY (source_skill_id) REFERENCES skills(id) ON DELETE CASCADE,
      FOREIGN KEY (target_skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS careers (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      average_salary TEXT,
      domain TEXT DEFAULT 'Tech'
    );

    CREATE TABLE IF NOT EXISTS career_skills (
      id TEXT PRIMARY KEY,
      career_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      required INTEGER DEFAULT 1,
      importance_weight REAL DEFAULT 1.0,
      UNIQUE(career_id, skill_id),
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      career_id TEXT NOT NULL,
      score REAL NOT NULL,
      explanation TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (career_id) REFERENCES careers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_career_id TEXT NOT NULL,
      overall_progress INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (target_career_id) REFERENCES careers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS roadmap_items (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      level INTEGER DEFAULT 1,
      status TEXT DEFAULT 'pending',
      estimated_hours INTEGER DEFAULT 20,
      reason TEXT NOT NULL,
      project_idea TEXT,
      FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_resources (
      id TEXT PRIMARY KEY,
      skill_id TEXT NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      url TEXT NOT NULL,
      difficulty TEXT DEFAULT 'Beginner',
      estimated_hours INTEGER DEFAULT 10,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS what_if_simulations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_job_id TEXT,
      target_career_id TEXT,
      before_score REAL NOT NULL,
      after_score REAL NOT NULL,
      delta REAL NOT NULL,
      unlocked_careers TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (target_job_id) REFERENCES jobs(id) ON DELETE SET NULL,
      FOREIGN KEY (target_career_id) REFERENCES careers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS what_if_skills (
      id TEXT PRIMARY KEY,
      simulation_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      UNIQUE(simulation_id, skill_id),
      FOREIGN KEY (simulation_id) REFERENCES what_if_simulations(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS github_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      username TEXT NOT NULL,
      profile_url TEXT NOT NULL,
      avatar_url TEXT,
      total_repos INTEGER DEFAULT 0,
      total_stars INTEGER DEFAULT 0,
      top_languages TEXT,
      data_source TEXT DEFAULT 'Live GitHub REST API v3',
      analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS github_evidences (
      id TEXT PRIMARY KEY,
      github_profile_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      evidence TEXT NOT NULL,
      confidence REAL DEFAULT 0.75,
      UNIQUE(github_profile_id, skill_id),
      FOREIGN KEY (github_profile_id) REFERENCES github_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_embeddings (
      job_id TEXT PRIMARY KEY,
      embedding TEXT NOT NULL,
      model_name TEXT NOT NULL,
      text_hash TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resume_embeddings (
      resume_id TEXT PRIMARY KEY,
      embedding TEXT NOT NULL,
      model_name TEXT NOT NULL,
      text_hash TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);
    CREATE INDEX IF NOT EXISTS idx_job_skills_job ON job_skills(job_id);
    CREATE INDEX IF NOT EXISTS idx_career_skills_career ON career_skills(career_id);
    CREATE INDEX IF NOT EXISTS idx_roadmap_items_roadmap ON roadmap_items(roadmap_id);
    CREATE INDEX IF NOT EXISTS idx_skill_relationships_source ON skill_relationships(source_skill_id);
    CREATE INDEX IF NOT EXISTS idx_skill_relationships_target ON skill_relationships(target_skill_id);
  `);

  // Migrations for existing databases
  try { db.exec("ALTER TABLE github_profiles ADD COLUMN data_source TEXT DEFAULT 'Live GitHub REST API v3';"); } catch {}
  try { db.exec("ALTER TABLE job_embeddings ADD COLUMN text_hash TEXT;"); } catch {}
  try { db.exec("ALTER TABLE resume_embeddings ADD COLUMN text_hash TEXT;"); } catch {}

  console.log('📦 SQLite database initialized with full schema and indexes.');
}
