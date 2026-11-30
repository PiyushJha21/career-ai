import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Load datasets
  const datasetDir = fs.existsSync(path.join(__dirname, '../../dataset'))
    ? path.join(__dirname, '../../dataset')
    : fs.existsSync(path.join(__dirname, '../dataset'))
    ? path.join(__dirname, '../dataset')
    : path.join(__dirname, '../src/dataset');
  const skillsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'skills.json'), 'utf-8'));
  const relationshipsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'skill_relationships.json'), 'utf-8'));
  const careersData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'careers.json'), 'utf-8'));
  const jobsData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'jobs.json'), 'utf-8'));
  const resourcesData = JSON.parse(fs.readFileSync(path.join(datasetDir, 'learning_resources.json'), 'utf-8'));

  // 1. Seed Skills
  console.log(`Inserting ${skillsData.length} skills...`);
  const skillMap = new Map<string, string>(); // Name -> ID

  for (const s of skillsData) {
    const skill = await prisma.skill.upsert({
      where: { name: s.name },
      update: {
        category: s.category,
        aliases: JSON.stringify(s.aliases),
        difficulty: s.difficulty,
        description: s.description,
      },
      create: {
        name: s.name,
        category: s.category,
        aliases: JSON.stringify(s.aliases),
        difficulty: s.difficulty,
        description: s.description,
      },
    });
    skillMap.set(s.name, skill.id);
  }

  // 2. Seed Skill Relationships
  console.log(`Inserting ${relationshipsData.length} skill relationships...`);
  for (const r of relationshipsData) {
    const sourceId = skillMap.get(r.source);
    const targetId = skillMap.get(r.target);

    if (sourceId && targetId) {
      await prisma.skillRelationship.upsert({
        where: {
          sourceSkillId_targetSkillId_relationshipType: {
            sourceSkillId: sourceId,
            targetSkillId: targetId,
            relationshipType: r.relationship,
          },
        },
        update: { strength: r.strength },
        create: {
          sourceSkillId: sourceId,
          targetSkillId: targetId,
          relationshipType: r.relationship,
          strength: r.strength,
        },
      });
    }
  }

  // 3. Seed Careers & CareerSkills
  console.log(`Inserting ${careersData.length} careers...`);
  const careerMap = new Map<string, string>();

  for (const c of careersData) {
    const career = await prisma.career.upsert({
      where: { name: c.name },
      update: {
        description: c.description,
        averageSalary: c.averageSalary,
        domain: c.domain,
      },
      create: {
        name: c.name,
        description: c.description,
        averageSalary: c.averageSalary,
        domain: c.domain,
      },
    });
    careerMap.set(c.name, career.id);

    // Upsert required skills
    for (const req of c.requiredSkills) {
      const skillId = skillMap.get(req.name);
      if (skillId) {
        await prisma.careerSkill.upsert({
          where: {
            careerId_skillId: { careerId: career.id, skillId },
          },
          update: { required: true, importanceWeight: req.weight },
          create: { careerId: career.id, skillId, required: true, importanceWeight: req.weight },
        });
      }
    }

    // Upsert preferred skills
    if (c.preferredSkills) {
      for (const pref of c.preferredSkills) {
        const skillId = skillMap.get(pref.name);
        if (skillId) {
          await prisma.careerSkill.upsert({
            where: {
              careerId_skillId: { careerId: career.id, skillId },
            },
            update: { required: false, importanceWeight: pref.weight },
            create: { careerId: career.id, skillId, required: false, importanceWeight: pref.weight },
          });
        }
      }
    }
  }

  // 4. Seed Jobs & JobSkills
  console.log(`Inserting ${jobsData.length} jobs...`);
  for (const j of jobsData) {
    // Check if exists by title + company
    let job = await prisma.job.findFirst({
      where: { title: j.title, company: j.company },
    });

    if (!job) {
      job = await prisma.job.create({
        data: {
          title: j.title,
          company: j.company,
          location: j.location,
          description: j.description,
          experienceLevel: j.experienceLevel,
          domain: j.domain,
          salaryRange: j.salaryRange,
          isSeedDemo: true,
        },
      });
    }

    // Link required skills
    for (const reqSkill of j.requiredSkills) {
      const skillId = skillMap.get(reqSkill);
      if (skillId) {
        const weight = j.skillWeights?.[reqSkill] || 0.9;
        await prisma.jobSkill.upsert({
          where: { jobId_skillId: { jobId: job.id, skillId } },
          update: { required: true, importanceWeight: weight },
          create: { jobId: job.id, skillId, required: true, importanceWeight: weight },
        });
      }
    }

    // Link preferred skills
    if (j.preferredSkills) {
      for (const prefSkill of j.preferredSkills) {
        const skillId = skillMap.get(prefSkill);
        if (skillId) {
          const weight = j.skillWeights?.[prefSkill] || 0.7;
          await prisma.jobSkill.upsert({
            where: { jobId_skillId: { jobId: job.id, skillId } },
            update: { required: false, importanceWeight: weight },
            create: { jobId: job.id, skillId, required: false, importanceWeight: weight },
          });
        }
      }
    }
  }

  // 5. Seed Learning Resources
  console.log(`Inserting ${resourcesData.length} learning resources...`);
  for (const lr of resourcesData) {
    const skillId = skillMap.get(lr.skill);
    if (skillId) {
      const existing = await prisma.learningResource.findFirst({
        where: { skillId, title: lr.title },
      });
      if (!existing) {
        await prisma.learningResource.create({
          data: {
            skillId,
            title: lr.title,
            type: lr.type,
            url: lr.url,
            difficulty: lr.difficulty,
            estimatedHours: lr.estimatedHours,
          },
        });
      }
    }
  }

  // 6. Seed Demo User: Piyush Kumar Jha
  console.log('Creating demo user: Piyush Kumar Jha...');
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: 'piyush@example.com' },
    update: {
      name: 'Piyush Kumar Jha',
      passwordHash,
    },
    create: {
      name: 'Piyush Kumar Jha',
      email: 'piyush@example.com',
      passwordHash,
    },
  });

  // Seed Demo Education
  await prisma.education.deleteMany({ where: { userId: demoUser.id } });
  await prisma.education.create({
    data: {
      userId: demoUser.id,
      institution: 'Delhi Technological University (DTU)',
      degree: 'Bachelor of Technology (B.Tech)',
      field: 'Computer Science and Engineering',
      startYear: 2022,
      endYear: 2026,
      grade: '8.8 CGPA',
    },
  });

  // Seed Demo Experience
  await prisma.experience.deleteMany({ where: { userId: demoUser.id } });
  await prisma.experience.create({
    data: {
      userId: demoUser.id,
      company: 'TechSphere Labs (Internship)',
      role: 'Backend Engineering Intern',
      description: 'Engineered high-performance RESTful APIs using Node.js and Express.js. Designed relational schemas with SQL and implemented JWT authentication pipelines.',
      startDate: 'May 2025',
      endDate: 'Aug 2025',
      isCurrent: false,
    },
  });

  // Seed Demo Projects
  await prisma.project.deleteMany({ where: { userId: demoUser.id } });
  await prisma.project.createMany({
    data: [
      {
        userId: demoUser.id,
        name: 'AI Career Intelligence Engine',
        description: 'Full-stack career analytics platform that parses resumes, computes semantic skill gaps, builds knowledge graphs, and runs What-If simulations.',
        technologies: 'Node.js, Express.js, TypeScript, Next.js, SQLite, REST API, Tailwind CSS',
        githubUrl: 'https://github.com/piyushkjha/ai-career-intelligence',
      },
      {
        userId: demoUser.id,
        name: 'Distributed E-Commerce Microservices API',
        description: 'Scalable backend service handling product catalog queries, payment webhooks, and relational order persistence.',
        technologies: 'JavaScript, Node.js, Express.js, SQL, REST API',
        githubUrl: 'https://github.com/piyushkjha/ecommerce-backend-api',
      },
      {
        userId: demoUser.id,
        name: 'Algorithmic Trading & Stock Visualizer',
        description: 'Analyzes market trends with Python and C++ algorithms and renders interactive financial metrics.',
        technologies: 'C++, Python, React, JavaScript',
        githubUrl: 'https://github.com/piyushkjha/algo-visualizer',
      },
    ],
  });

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

  await prisma.userSkill.deleteMany({ where: { userId: demoUser.id } });
  for (const ds of demoSkills) {
    const sId = skillMap.get(ds.name);
    if (sId) {
      await prisma.userSkill.create({
        data: {
          userId: demoUser.id,
          skillId: sId,
          proficiency: ds.proficiency,
          confidence: ds.confidence,
          evidenceSource: ds.source,
        },
      });
    }
  }

  // Seed Demo GitHub Profile & Evidences
  await prisma.githubEvidence.deleteMany({});
  await prisma.githubProfile.deleteMany({ where: { userId: demoUser.id } });

  const ghProfile = await prisma.githubProfile.create({
    data: {
      userId: demoUser.id,
      username: 'piyushkumarjha',
      profileUrl: 'https://github.com/piyushkumarjha',
      avatarUrl: 'https://avatars.githubusercontent.com/u/9919?v=4',
      totalRepos: 18,
      totalStars: 42,
      topLanguages: JSON.stringify({
        JavaScript: 42,
        TypeScript: 26,
        'C++': 18,
        Python: 14,
      }),
    },
  });

  const ghEvidences = [
    { skill: 'JavaScript', evidence: 'Primary language across 8 public repositories (4,800+ lines)', confidence: 0.95 },
    { skill: 'Node.js', evidence: 'Implemented Express backend servers in 5 repos with full test coverage', confidence: 0.92 },
    { skill: 'React', evidence: 'Modern UI components and hooks across 3 frontend repositories', confidence: 0.85 },
    { skill: 'C++', evidence: 'DSA algorithms and competitive programming solutions repository (120+ commits)', confidence: 0.88 },
  ];

  for (const ge of ghEvidences) {
    const sId = skillMap.get(ge.skill);
    if (sId) {
      await prisma.githubEvidence.create({
        data: {
          githubProfileId: ghProfile.id,
          skillId: sId,
          evidence: ge.evidence,
          confidence: ge.confidence,
        },
      });
    }
  }

  // Seed Demo Resume
  await prisma.resume.deleteMany({ where: { userId: demoUser.id } });
  await prisma.resume.create({
    data: {
      userId: demoUser.id,
      fileName: 'Piyush_Kumar_Jha_Resume.pdf',
      fileSize: 45200,
      mimeType: 'application/pdf',
      extractedText: `PIYUSH KUMAR JHA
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
      parsedData: JSON.stringify({
        skills: ['JavaScript', 'TypeScript', 'C++', 'Java', 'Python', 'SQL', 'Node.js', 'Express.js', 'React', 'Next.js', 'Tailwind CSS', 'REST API', 'Data Structures & Algorithms', 'Authentication & Security', 'Git'],
        education: [{ institution: 'Delhi Technological University', degree: 'B.Tech CSE', year: '2022-2026' }],
        projects: ['AI Career Intelligence Engine', 'Distributed E-Commerce Microservices', 'Algorithmic Trading & Stock Visualizer'],
      }),
    },
  });

  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
