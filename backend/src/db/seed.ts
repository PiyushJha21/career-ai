import { db, initDatabase } from './database';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

function uuid() {
  return crypto.randomUUID();
}

export function seed() {
  console.log('🌱 Seeding SQLite database...');
  initDatabase();

  const datasetDir = path.join(__dirname, '../dataset');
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

  const insertAllSkills = db.transaction((skills: any[]) => {
    for (const s of skills) {
      const existing: any = selectSkillId.get(s.name);
      const id = existing ? existing.id : uuid();
      insertSkill.run(id, s.name, s.category, JSON.stringify(s.aliases), s.difficulty, s.description);
      skillMap.set(s.name, id);
    }
  });
  insertAllSkills(skillsData);
  console.log(`✓ Inserted ${skillsData.length} skills`);

  // 2. Insert Skill Relationships
  const insertRel = db.prepare(`
    INSERT INTO skill_relationships (id, source_skill_id, target_skill_id, relationship_type, strength)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_skill_id, target_skill_id, relationship_type) DO UPDATE SET
      strength = excluded.strength
  `);

  const insertAllRels = db.transaction((rels: any[]) => {
    for (const r of rels) {
      const sId = skillMap.get(r.source);
      const tId = skillMap.get(r.target);
      if (sId && tId) {
        insertRel.run(uuid(), sId, tId, r.relationship, r.strength);
      }
    }
  });
  insertAllRels(relationshipsData);
  console.log(`✓ Inserted ${relationshipsData.length} skill relationships`);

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

  const insertAllCareers = db.transaction((careers: any[]) => {
    for (const c of careers) {
      const existing: any = selectCareerId.get(c.name);
      const cId = existing ? existing.id : uuid();
      insertCareer.run(cId, c.name, c.description, c.averageSalary, c.domain);

      for (const req of c.requiredSkills) {
        const sId = skillMap.get(req.name);
        if (sId) {
          insertCareerSkill.run(uuid(), cId, sId, 1, req.weight);
        }
      }
      if (c.preferredSkills) {
        for (const pref of c.preferredSkills) {
          const sId = skillMap.get(pref.name);
          if (sId) {
            insertCareerSkill.run(uuid(), cId, sId, 0, pref.weight);
          }
        }
      }
    }
  });
  insertAllCareers(careersData);
  console.log(`✓ Inserted ${careersData.length} career tracks`);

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

  const insertAllJobs = db.transaction((jobs: any[]) => {
    for (const j of jobs) {
      let existing: any = selectJob.get(j.title, j.company);
      let jId = existing ? existing.id : uuid();
      if (!existing) {
        insertJob.run(jId, j.title, j.company, j.location, j.description, j.experienceLevel, j.domain, j.salaryRange);
      }

      for (const req of j.requiredSkills) {
        const sId = skillMap.get(req);
        if (sId) {
          const weight = j.skillWeights?.[req] || 0.9;
          insertJobSkill.run(uuid(), jId, sId, 1, weight);
        }
      }
      if (j.preferredSkills) {
        for (const pref of j.preferredSkills) {
          const sId = skillMap.get(pref);
          if (sId) {
            const weight = j.skillWeights?.[pref] || 0.7;
            insertJobSkill.run(uuid(), jId, sId, 0, weight);
          }
        }
      }
    }
  });
  insertAllJobs(jobsData);
  console.log(`✓ Inserted ${jobsData.length} job postings`);

  // 5. Insert Learning Resources
  const selectResource = db.prepare('SELECT id FROM learning_resources WHERE skill_id = ? AND title = ?');
  const insertResource = db.prepare(`
    INSERT INTO learning_resources (id, skill_id, title, type, url, difficulty, estimated_hours)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAllResources = db.transaction((resources: any[]) => {
    for (const r of resources) {
      const sId = skillMap.get(r.skill);
      if (sId) {
        const existing = selectResource.get(sId, r.title);
        if (!existing) {
          insertResource.run(uuid(), sId, r.title, r.type, r.url, r.difficulty, r.estimatedHours);
        }
      }
    }
  });
  insertAllResources(resourcesData);
  console.log(`✓ Inserted ${resourcesData.length} learning resources`);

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
  const existingUser: any = selectUser.get('piyush@example.com');
  const userId = existingUser ? existingUser.id : uuid();
  insertUser.run(userId, 'Piyush Kumar Jha', 'piyush@example.com', passwordHash);
  console.log('✓ Created demo user: Piyush Kumar Jha (piyush@example.com / Password123!)');

  // Seed Education
  db.prepare('DELETE FROM educations WHERE user_id = ?').run(userId);
  db.prepare(`
    INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year, grade)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuid(), userId, 'Delhi Technological University (DTU)', 'Bachelor of Technology (B.Tech)', 'Computer Science and Engineering', 2022, 2026, '8.8 CGPA');

  // Seed Experience
  db.prepare('DELETE FROM experiences WHERE user_id = ?').run(userId);
  db.prepare(`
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
  db.prepare('DELETE FROM projects WHERE user_id = ?').run(userId);
  const insertProject = db.prepare(`
    INSERT INTO projects (id, user_id, name, description, technologies, github_url, live_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertProject.run(
    uuid(),
    userId,
    'AI Career Intelligence Engine',
    'Full-stack career analytics platform that parses resumes, computes semantic skill gaps, builds knowledge graphs, and runs What-If simulations.',
    'Node.js, Express.js, TypeScript, Next.js, SQLite, REST API, Tailwind CSS',
    'https://github.com/piyushkumarjha/ai-career-intelligence',
    'http://localhost:3000'
  );
  insertProject.run(
    uuid(),
    userId,
    'Distributed E-Commerce Microservices API',
    'Scalable backend service handling product catalog queries, payment webhooks, and relational order persistence.',
    'JavaScript, Node.js, Express.js, SQL, REST API',
    'https://github.com/piyushkumarjha/ecommerce-backend-api',
    null
  );
  insertProject.run(
    uuid(),
    userId,
    'Algorithmic Trading & Stock Visualizer',
    'Analyzes market trends with Python and C++ algorithms and renders interactive financial metrics.',
    'C++, Python, React, JavaScript',
    'https://github.com/piyushkumarjha/algo-visualizer',
    null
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

  db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(userId);
  const insertUserSkill = db.prepare(`
    INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const ds of demoSkills) {
    const sId = skillMap.get(ds.name);
    if (sId) {
      insertUserSkill.run(uuid(), userId, sId, ds.proficiency, ds.confidence, ds.source);
    }
  }

  // Seed Demo GitHub Profile & Evidences
  db.prepare('DELETE FROM github_evidences WHERE github_profile_id IN (SELECT id FROM github_profiles WHERE user_id = ?)').run(userId);
  db.prepare('DELETE FROM github_profiles WHERE user_id = ?').run(userId);

  const ghProfileId = uuid();
  db.prepare(`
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
  `);
  for (const ge of ghEvidences) {
    const sId = skillMap.get(ge.skill);
    if (sId) {
      insertGhEvidence.run(uuid(), ghProfileId, sId, ge.evidence, ge.confidence);
    }
  }

  // Seed Demo Resume
  db.prepare('DELETE FROM resumes WHERE user_id = ?').run(userId);
  db.prepare(`
    INSERT INTO resumes (id, user_id, file_name, file_size, mime_type, extracted_text, parsed_data)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    uuid(),
    userId,
    'Piyush_Kumar_Jha_Resume.pdf',
    45200,
    'application/pdf',
    `PIYUSH KUMAR JHA
B.Tech in Computer Science and Engineering | Delhi Technological University
Email: piyush@example.com | GitHub: github.com/piyushkumarjha

TECHNICAL SKILLS:
Languages: JavaScript, TypeScript, C++, Java, Python, SQL
Frameworks & Libraries: Node.js, Express.js, React, Next.js, Tailwind CSS
Databases & Concepts: SQL, PostgreSQL, REST APIs, Data Structures & Algorithms, Authentication & Security, Git

EXPERIENCE:
Backend Engineering Intern | TechSphere Labs (May 2025 - Aug 2025)
- Designed and deployed RESTful microservice APIs using Node.js and Express.js.
- Optimized SQL database queries and implemented JWT authentication.

PROJECTS:
1. AI Career Intelligence Engine (Node.js, Express, TypeScript, Next.js, SQLite, REST API)
- Developed an AI career assistant analyzing resumes, skill knowledge graphs, and What-If career trajectories.
2. Distributed E-Commerce Microservices (JavaScript, Node.js, Express, SQL)
- Built backend APIs for high-throughput order processing and inventory persistence.
3. Algorithmic Trading & Stock Visualizer (C++, Python, React)
- Implemented core mathematical algorithms with interactive UI visualizations.`,
    JSON.stringify({
      skills: ['JavaScript', 'TypeScript', 'C++', 'Java', 'Python', 'SQL', 'Node.js', 'Express.js', 'React', 'Next.js', 'Tailwind CSS', 'REST API', 'Data Structures & Algorithms', 'Authentication & Security', 'Git'],
      education: [{ institution: 'Delhi Technological University', degree: 'B.Tech CSE', year: '2022-2026' }],
      projects: ['AI Career Intelligence Engine', 'Distributed E-Commerce Microservices', 'Algorithmic Trading & Stock Visualizer'],
    })
  );

  console.log('🎉 SQLite database seeded successfully!');
}

if (require.main === module) {
  seed();
}
