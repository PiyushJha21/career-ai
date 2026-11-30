import { db, initDatabase } from './database';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

function uuid() {
  return crypto.randomUUID();
}

export async function seed() {
  console.log('🌱 Seeding PostgreSQL database...');
  await initDatabase();

  const datasetDir = path.resolve(__dirname, '../../../dataset');
  const skillsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'skills.json'), 'utf-8'));
  const relationshipsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'skill_relationships.json'), 'utf-8'));
  const careersData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'careers.json'), 'utf-8'));
  const jobsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'jobs.json'), 'utf-8'));
  const resourcesData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'learning_resources.json'), 'utf-8'));

  const skillMap = new Map<string, string>(); // Skill name -> ID

  // 1. Insert Skills
  const insertSkill = db.prepare(`
    INSERT INTO skills (id, name, category, aliases, difficulty, description)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      category = excluded.category,
      aliases = excluded.aliases,
      difficulty = excluded.difficulty,
      description = excluded.description
  `);

  const selectSkillId = db.prepare('SELECT id FROM skills WHERE name = ?');

  for (const s of skillsData) {
    const existing: any = await selectSkillId.get(s.name);
    const id = existing ? existing.id : uuid();
    await insertSkill.run(id, s.name, s.category, JSON.stringify(s.aliases), s.difficulty, s.description);
    skillMap.set(s.name, id);
  }
  console.log(`✓ Inserted/Verified ${skillsData.length} skills in PostgreSQL`);

  // 2. Insert Skill Relationships
  const insertRel = db.prepare(`
    INSERT INTO skill_relationships (id, source_skill_id, target_skill_id, relationship_type, strength)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_skill_id, target_skill_id, relationship_type) DO UPDATE SET
      strength = excluded.strength
  `);

  for (const r of relationshipsData) {
    const sId = skillMap.get(r.source);
    const tId = skillMap.get(r.target);
    if (sId && tId) {
      await insertRel.run(uuid(), sId, tId, r.relationship, r.strength);
    }
  }
  console.log(`✓ Inserted/Verified ${relationshipsData.length} skill relationships in PostgreSQL`);

  // 3. Insert Careers & Career Skills
  const insertCareer = db.prepare(`
    INSERT INTO careers (id, name, description, average_salary, domain)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      description = excluded.description,
      average_salary = excluded.average_salary,
      domain = excluded.domain
  `);
  const selectCareerId = db.prepare('SELECT id FROM careers WHERE name = ?');
  const insertCareerSkill = db.prepare(`
    INSERT INTO career_skills (id, career_id, skill_id, required, importance_weight)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(career_id, skill_id) DO UPDATE SET
      required = excluded.required,
      importance_weight = excluded.importance_weight
  `);

  for (const c of careersData) {
    const existing: any = await selectCareerId.get(c.name);
    const cId = existing ? existing.id : uuid();
    await insertCareer.run(cId, c.name, c.description, c.averageSalary, c.domain);

    for (const req of c.requiredSkills) {
      const sId = skillMap.get(req.name);
      if (sId) {
        await insertCareerSkill.run(uuid(), cId, sId, 1, req.weight);
      }
    }
    if (c.preferredSkills) {
      for (const pref of c.preferredSkills) {
        const sId = skillMap.get(pref.name);
        if (sId) {
          await insertCareerSkill.run(uuid(), cId, sId, 0, pref.weight);
        }
      }
    }
  }
  console.log(`✓ Inserted/Verified ${careersData.length} career tracks in PostgreSQL`);

  // 4. Insert Jobs & Job Skills
  const selectJob = db.prepare('SELECT id FROM jobs WHERE title = ? AND company = ?');
  const insertJob = db.prepare(`
    INSERT INTO jobs (id, title, company, location, description, experience_level, domain, salary_range, is_seed_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const insertJobSkill = db.prepare(`
    INSERT INTO job_skills (id, job_id, skill_id, required, importance_weight)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(job_id, skill_id) DO UPDATE SET
      required = excluded.required,
      importance_weight = excluded.importance_weight
  `);

  for (const j of jobsData) {
    let existing: any = await selectJob.get(j.title, j.company);
    let jId = existing ? existing.id : uuid();
    if (!existing) {
      await insertJob.run(jId, j.title, j.company, j.location, j.description, j.experienceLevel, j.domain, j.salaryRange);
    }

    for (const req of j.requiredSkills) {
      const sId = skillMap.get(req);
      if (sId) {
        const weight = j.skillWeights?.[req] || 0.9;
        await insertJobSkill.run(uuid(), jId, sId, 1, weight);
      }
    }
    if (j.preferredSkills) {
      for (const pref of j.preferredSkills) {
        const sId = skillMap.get(pref);
        if (sId) {
          const weight = j.skillWeights?.[pref] || 0.7;
          await insertJobSkill.run(uuid(), jId, sId, 0, weight);
        }
      }
    }
  }
  console.log(`✓ Inserted/Verified ${jobsData.length} job postings in PostgreSQL`);

  // 5. Insert Learning Resources
  const selectResource = db.prepare('SELECT id FROM learning_resources WHERE skill_id = ? AND title = ?');
  const insertResource = db.prepare(`
    INSERT INTO learning_resources (id, skill_id, title, type, url, difficulty, estimated_hours)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of resourcesData) {
    const sId = skillMap.get(r.skill);
    if (sId) {
      const existing = await selectResource.get(sId, r.title);
      if (!existing) {
        await insertResource.run(uuid(), sId, r.title, r.type, r.url, r.difficulty, r.estimatedHours);
      }
    }
  }
  console.log(`✓ Inserted/Verified ${resourcesData.length} learning resources in PostgreSQL`);

  // 6. Create Demo User: Piyush Kumar Jha
  const selectUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, password_hash)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET
      name = excluded.name,
      password_hash = excluded.password_hash
  `);

  const passwordHash = bcrypt.hashSync('Password123!', 10);
  const existingUser: any = await selectUser.get('piyush@example.com');
  const userId = existingUser ? existingUser.id : uuid();
  await insertUser.run(userId, 'Piyush Kumar Jha', 'piyush@example.com', passwordHash);
  console.log('✓ Created/Verified demo user: Piyush Kumar Jha (piyush@example.com)');

  // Seed Education
  await db.prepare('DELETE FROM educations WHERE user_id = ?').run(userId);
  await db.prepare(`
    INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year, grade)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuid(), userId, 'Delhi Technological University (DTU)', 'Bachelor of Technology (B.Tech)', 'Computer Science and Engineering', 2022, 2026, '8.8 CGPA');

  // Seed Experience
  await db.prepare('DELETE FROM experiences WHERE user_id = ?').run(userId);
  await db.prepare(`
    INSERT INTO experiences (id, user_id, company, role, description, start_date, end_date, is_current)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0)
  `).run(
    uuid(),
    userId,
    'TechSphere Labs (Internship)',
    'Backend Engineering Intern',
    'Engineered high-performance RESTful APIs using Node.js and Express.js. Designed relational schemas with SQL and implemented JWT authentication pipelines.',
    'May 2025',
    'Aug 2025'
  );

  // Seed Projects
  await db.prepare('DELETE FROM projects WHERE user_id = ?').run(userId);
  const insertProject = db.prepare(`
    INSERT INTO projects (id, user_id, name, description, technologies, github_url, live_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  await insertProject.run(
    uuid(),
    userId,
    'AI Career Intelligence Engine',
    'Full-stack career analytics platform that parses resumes, computes semantic skill gaps, builds knowledge graphs, and runs What-If simulations.',
    'Node.js, Express.js, TypeScript, Next.js, PostgreSQL, REST API, Tailwind CSS',
    'https://github.com/piyushkumarjha/ai-career-intelligence',
    'http://localhost:3000'
  );

  // Seed Demo User Skills
  const demoSkills = [
    { name: 'JavaScript', proficiency: 4, confidence: 0.95, source: 'resume' },
    { name: 'Node.js', proficiency: 4, confidence: 0.92, source: 'project' },
    { name: 'Express.js', proficiency: 4, confidence: 0.9, source: 'project' },
    { name: 'SQL', proficiency: 4, confidence: 0.88, source: 'resume' },
    { name: 'REST API', proficiency: 4, confidence: 0.9, source: 'project' },
    { name: 'React', proficiency: 3, confidence: 0.82, source: 'resume' },
    { name: 'C++', proficiency: 4, confidence: 0.85, source: 'resume' },
    { name: 'Java', proficiency: 3, confidence: 0.8, source: 'resume' },
    { name: 'Python', proficiency: 3, confidence: 0.78, source: 'project' },
    { name: 'Data Structures & Algorithms', proficiency: 4, confidence: 0.88, source: 'resume' },
    { name: 'Git', proficiency: 4, confidence: 0.9, source: 'github' },
    { name: 'HTML & CSS', proficiency: 4, confidence: 0.9, source: 'resume' },
  ];

  await db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(userId);
  const insertUserSkill = db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const ds of demoSkills) {
    const sId = skillMap.get(ds.name);
    if (sId) {
      await insertUserSkill.run(uuid(), userId, sId, ds.proficiency, ds.confidence, ds.source);
    }
  }

  // Seed Demo GitHub Profile & Evidences
  await db.prepare('DELETE FROM github_evidences WHERE github_profile_id IN (SELECT id FROM github_profiles WHERE user_id = ?)').run(userId);
  await db.prepare('DELETE FROM github_profiles WHERE user_id = ?').run(userId);

  const ghProfileId = uuid();
  await db.prepare(`
    INSERT INTO github_profiles (id, user_id, username, profile_url, avatar_url, total_repos, total_stars, top_languages, data_source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ghProfileId,
    userId,
    'piyushkumarjha',
    'https://github.com/piyushkumarjha',
    'https://avatars.githubusercontent.com/u/9919?v=4',
    18,
    42,
    JSON.stringify({
      JavaScript: 42,
      TypeScript: 26,
      'C++': 18,
      Python: 14,
    }),
    'Demonstration Seed Data'
  );

  const ghEvidences = [
    { skill: 'JavaScript', evidence: 'Primary language across 8 public repositories (4,800+ lines)', confidence: 0.95 },
    { skill: 'Node.js', evidence: 'Implemented Express backend servers in 5 repos with full test coverage', confidence: 0.92 },
    { skill: 'React', evidence: 'Modern UI components and hooks across 3 frontend repositories', confidence: 0.85 },
    { skill: 'C++', evidence: 'DSA algorithms and competitive programming solutions repository (120+ commits)', confidence: 0.88 },
  ];

  const insertGhEvidence = db.prepare(`
    INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(github_profile_id, skill_id) DO UPDATE SET
      evidence = excluded.evidence,
      confidence = excluded.confidence
  `);
  for (const ge of ghEvidences) {
    const sId = skillMap.get(ge.skill);
    if (sId) {
      await insertGhEvidence.run(uuid(), ghProfileId, sId, ge.evidence, ge.confidence);
    }
  }

  console.log('🎉 PostgreSQL database verified & seeded successfully!');
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
