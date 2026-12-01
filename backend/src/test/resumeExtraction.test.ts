import { db, pool, initDatabase } from '../db/database';
import { loadOntology, loadOntologyAsync, clearOntologyCache, getSkillsDatasetPath, normalizeSkillName } from '../ai/normalizer';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { parseResumeText, extractRawTextFromBuffer } from '../ai/resumeParser';
import {
  persistExtractedSkills,
  persistExtractedEducation,
  sanitizeConfidence,
  determineProficiency,
  uploadAndParseResume,
  getLatestResume
} from '../controllers/resumeController';
import crypto from 'crypto';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}${details ? ` -> ${details}` : ''}`);
    throw new Error(`Test assertion failed: ${testName}`);
  }
}

async function runComprehensiveResumeTestSuite() {
  console.log('========================================================================================');
  console.log('🧪 COMPREHENSIVE RESUME SKILL EXTRACTION & PERSISTENCE TEST SUITE');
  console.log('========================================================================================\n');

  // Ensure database schema and lower(name) unique index are up-to-date
  await initDatabase();

  // -------------------------------------------------------------------------------------------------
  // 1. Ontology Path & Loading Integrity
  // -------------------------------------------------------------------------------------------------
  console.log('--- 1. Ontology Resolution & Dataset Seeding ---');
  clearOntologyCache();

  const datasetPath = getSkillsDatasetPath();
  assert(!!datasetPath, 'Canonical skills.json located across environments', `Path: ${datasetPath}`);

  // Test synchronous ontology loading
  const syncOntology = loadOntology();
  assert(syncOntology.canonicalList.length >= 67, 'Sync loadOntology() loaded >= 67 canonical skills', `Count: ${syncOntology.canonicalList.length}`);
  assert(syncOntology.aliasMap.size >= 280, 'Sync loadOntology() loaded >= 280 aliases', `Size: ${syncOntology.aliasMap.size}`);

  // Test asynchronous ontology loading from PostgreSQL
  clearOntologyCache();
  const asyncOntology = await loadOntologyAsync();
  assert(asyncOntology.canonicalList.length >= 67, 'Async loadOntologyAsync() loaded >= 67 canonical skills from PostgreSQL', `Count: ${asyncOntology.canonicalList.length}`);
  assert(asyncOntology.aliasMap.size >= 280, 'Async loadOntologyAsync() loaded >= 280 aliases', `Size: ${asyncOntology.aliasMap.size}`);

  // -------------------------------------------------------------------------------------------------
  // 2. Realistic Resume Skill Extraction
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 2. Skill Extraction from Realistic Resume ---');

  const sampleResume = `
PIYUSH KUMAR JHA
B.Tech Computer Science and Engineering | Delhi Technological University
Email: piyush@example.com | GitHub: github.com/piyushkumarjha

TECHNICAL SKILLS:
Languages: JavaScript, TypeScript, C++, Java, Python, SQL
Frameworks & Libraries: Node.js, Express.js, React, Next.js, Tailwind CSS
Databases & Cloud: SQL, PostgreSQL, MongoDB, Redis, Docker, AWS, Git
Core Concepts: REST APIs, Data Structures & Algorithms, Authentication & Security, Microservices

WORK EXPERIENCE:
Backend Engineering Intern | TechSphere Labs (May 2025 - Aug 2025)
- Architected high-throughput RESTful microservices using Node.js and Express.js.
- Optimized PostgreSQL relational queries, indexing, and JWT authentication flows.

PROJECTS:
1. AI Career Intelligence Engine (Node.js, Express, TypeScript, Next.js, PostgreSQL, REST API)
- Developed an AI career assistant analyzing resumes, skill knowledge graphs, and What-If career trajectories.
2. Distributed E-Commerce Microservices (JavaScript, Node.js, Express, SQL)
- Built backend APIs for high-throughput order processing and inventory persistence.
`;

  const parsed = parseResumeText(sampleResume);

  assert(parsed.structured.skills.length >= 15, 'Extracted >= 15 skills from realistic resume', `Found: ${parsed.structured.skills.length}`);

  const expectedKeySkills = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'SQL',
    'PostgreSQL', 'MongoDB', 'Redis', 'Node.js', 'Express.js',
    'React', 'Next.js', 'Docker', 'AWS', 'Git', 'REST API', 'Microservices'
  ];

  for (const expected of expectedKeySkills) {
    const found = parsed.structured.skills.includes(expected);
    assert(found, `Key skill "${expected}" detected in resume`);
  }

  // -------------------------------------------------------------------------------------------------
  // 3. Alias Normalization & False-Positive Disambiguation
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 3. Alias Normalization & Disambiguation ---');

  const aliasText = 'Candidate has expertise in JS, Postgres, React.js, and Golang backend development.';
  const extractedAliases = extractSkillsFromText(aliasText, 'skills');
  const aliasNames = extractedAliases.map((s) => s.skill.name);

  assert(aliasNames.includes('JavaScript'), 'Alias "JS" correctly normalized to "JavaScript"');
  assert(aliasNames.includes('PostgreSQL'), 'Alias "Postgres" correctly normalized to "PostgreSQL"');
  assert(aliasNames.includes('React'), 'Alias "React.js" correctly normalized to "React"');
  assert(aliasNames.includes('Go'), 'Alias "Golang" correctly normalized to "Go"');

  // Verify non-technical ambiguous terms do NOT falsely match
  const nonTechnicalText = 'The team had to react quickly to the unexpected news, and decided to git going immediately.';
  const ambiguousResults = extractSkillsFromText(nonTechnicalText, 'general');
  const ambiguousNames = ambiguousResults.map((s) => s.skill.name);

  assert(!ambiguousNames.includes('React'), 'Non-technical conversational "react" not falsely matched');
  assert(!ambiguousNames.includes('Git'), 'Non-technical conversational "git" not falsely matched');

  // -------------------------------------------------------------------------------------------------
  // 4. Confidence Validation & Proficiency Calibration
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 4. Confidence & Proficiency Handling ---');

  assert(sanitizeConfidence(0) === 0, 'Confidence value of 0 is strictly preserved (not overwritten by default)');
  assert(sanitizeConfidence(0.95) === 0.95, 'Valid confidence value 0.95 is preserved');
  assert(sanitizeConfidence(null) === 0.8, 'Missing null confidence falls back to neutral default 0.8');
  assert(sanitizeConfidence(undefined) === 0.8, 'Missing undefined confidence falls back to neutral default 0.8');
  assert(sanitizeConfidence(NaN) === 0.8, 'NaN confidence falls back to neutral default 0.8');
  assert(sanitizeConfidence(1.5) === 1.0, 'Out-of-range confidence > 1 capped at 1.0');
  assert(sanitizeConfidence(-0.5) === 0.0, 'Out-of-range confidence < 0 bounded at 0.0');

  assert(determineProficiency({ occurrences: 1 }) === 3, 'Single mention defaults to schema neutral proficiency 3');
  assert(determineProficiency({ occurrences: 3, matchedSection: 'experience' }) === 4, 'Multiple mentions in experience calibrated to proficiency 4');
  assert(determineProficiency({ proficiency: 5 }) === 5, 'Explicit valid proficiency 5 respected');

  // -------------------------------------------------------------------------------------------------
  // 5. Skill Exists in Ontology vs Missing from Ontology
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 5. Ontology Existence & Dynamic Registration ---');

  const testUserId = `test-user-${crypto.randomUUID()}`;
  await db.prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)').run(
    testUserId, 'Integration Test User', `${testUserId}@example.com`, 'hash'
  );

  const client = await pool.connect();
  try {
    // A. Skill already exists in ontology: "Python"
    const existingSkillResult = await persistExtractedSkills(client, testUserId, [
      { skill: { name: 'Python' }, confidence: 0.9, occurrences: 2 }
    ]);
    assert(existingSkillResult.persistedCount === 1, 'Existing skill "Python" persisted');
    assert(existingSkillResult.newlyAddedCount === 1, 'Existing skill marked as newly added to user');

    const pythonDbSkill: any = await client.query('SELECT id FROM skills WHERE LOWER(name) = $1', ['python']);
    const pythonUserSkill: any = await client.query('SELECT skill_id, confidence FROM user_skills WHERE user_id = $1 AND skill_id = $2', [testUserId, pythonDbSkill.rows[0].id]);
    assert(pythonUserSkill.rows.length === 1, 'User skill linked to canonical Python UUID in PostgreSQL');

    // B. Skill missing from ontology: "BunJS_Runtime_Test"
    const uniqueMissingSkillName = `BunJS_Test_${Date.now()}`;
    const missingSkillResult = await persistExtractedSkills(client, testUserId, [
      { skill: { name: uniqueMissingSkillName, category: 'Backend' }, confidence: 0.85, occurrences: 1 }
    ]);
    assert(missingSkillResult.persistedCount === 1, 'Missing skill safely registered and persisted');
    assert(missingSkillResult.newlyAddedCount === 1, 'Missing skill marked as newly added');

    const registeredDbSkill = await client.query('SELECT id, name FROM skills WHERE LOWER(name) = LOWER($1)', [uniqueMissingSkillName]);
    assert(registeredDbSkill.rows.length === 1, `Missing skill "${uniqueMissingSkillName}" successfully created in skills table`);

    // Clean up dynamic skill
    await client.query('DELETE FROM skills WHERE id = $1', [registeredDbSkill.rows[0].id]);

    // -------------------------------------------------------------------------------------------------
    // 6. Case-Insensitive Duplicate Skills & Concurrency
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 6. Case-Insensitive Uniqueness & Input Deduplication ---');

    // Test with mixed-case variations in input: ['java', 'JAVA', 'Java']
    const duplicateSkillsInput = [
      { skill: { name: 'java' }, confidence: 0.7, occurrences: 1 },
      { skill: { name: 'JAVA' }, confidence: 0.95, occurrences: 2 },
      { skill: { name: 'Java' }, confidence: 0.8, occurrences: 1 },
    ];

    const deduplicatedResult = await persistExtractedSkills(client, testUserId, duplicateSkillsInput);
    assert(deduplicatedResult.uniqueExtractedCount === 1, 'Input deduplicated from 3 case variants to 1 unique canonical entry');
    assert(deduplicatedResult.persistedCount === 1, 'Exactly 1 user_skills record persisted for Java');

    const javaUserSkill = await client.query(
      'SELECT us.proficiency, us.confidence FROM user_skills us JOIN skills s ON us.skill_id = s.id WHERE us.user_id = $1 AND LOWER(s.name) = $2',
      [testUserId, 'java']
    );
    assert(javaUserSkill.rows.length === 1, 'Exactly 1 Java record in user_skills');
    assert(javaUserSkill.rows[0].confidence === 0.95, 'Merged confidence preserved maximum confidence (0.95)');

    // Verify database constraint prevents case-insensitive duplicate in skills table
    let duplicateInsertFailed = false;
    try {
      await client.query(`
        INSERT INTO skills (id, name, category, aliases, difficulty)
        VALUES ($1, $2, $3, $4, $5)
      `, [crypto.randomUUID(), 'jAvA', 'Backend', '[]', 'Intermediate']);
    } catch (err: any) {
      duplicateInsertFailed = err.code === '23505'; // unique_violation
    }
    assert(duplicateInsertFailed, 'PostgreSQL unique index on LOWER(name) blocks direct case-insensitive duplicate insertion');

    // -------------------------------------------------------------------------------------------------
    // 7. Repeated Upload & Idempotency
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 7. Idempotency & Count Accuracy ---');

    const initialUserSkills = await client.query('SELECT COUNT(*) as count FROM user_skills WHERE user_id = $1', [testUserId]);
    const initialCount = parseInt(initialUserSkills.rows[0].count, 10);

    // Re-run Java persistence
    const reUploadResult = await persistExtractedSkills(client, testUserId, [
      { skill: { name: 'Java' }, confidence: 0.95, occurrences: 2 }
    ]);

    assert(reUploadResult.persistedCount === 1, 'Re-upload successfully processed existing skill');
    assert(reUploadResult.newlyAddedCount === 0, 'Re-upload accurately reported 0 newly added skills');
    assert(reUploadResult.updatedCount === 1, 'Re-upload accurately reported 1 updated skill');

    const postUserSkills = await client.query('SELECT COUNT(*) as count FROM user_skills WHERE user_id = $1', [testUserId]);
    const postCount = parseInt(postUserSkills.rows[0].count, 10);
    assert(postCount === initialCount, 'Database user_skills row count remained identical (zero duplicates created)');

    // -------------------------------------------------------------------------------------------------
    // 8. Education Persistence & Non-Destructive Preservation
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 8. Safe Education Persistence ---');

    // Seed existing education
    await client.query(`
      INSERT INTO educations (id, user_id, institution, degree, field, start_year, end_year)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [crypto.randomUUID(), testUserId, 'Existing University of Science', 'Bachelor of Science', 'Physics', 2020, 2024]);

    // Test: Empty education extraction must PRESERVE existing education
    await persistExtractedEducation(client, testUserId, []);
    const preservedEdu = await client.query('SELECT institution, degree, field FROM educations WHERE user_id = $1', [testUserId]);
    assert(preservedEdu.rows.length === 1, 'Empty education list does NOT delete existing education');
    assert(preservedEdu.rows[0].institution === 'Existing University of Science', 'Existing institution preserved');
    assert(preservedEdu.rows[0].degree === 'Bachelor of Science', 'Existing non-fabricated degree preserved');
    assert(preservedEdu.rows[0].field === 'Physics', 'Existing non-fabricated field (Physics) preserved');

    // Test: Valid education extraction replaces properly
    await persistExtractedEducation(client, testUserId, [
      { institution: 'Delhi Technological University', degree: 'Bachelor of Technology (B.Tech)', field: 'Computer Science' }
    ]);
    const updatedEdu = await client.query('SELECT institution, degree, field FROM educations WHERE user_id = $1', [testUserId]);
    assert(updatedEdu.rows.length === 1, 'Valid education entry replaced previous record');
    assert(updatedEdu.rows[0].institution === 'Delhi Technological University', 'Updated institution recorded');

  } finally {
    client.release();
  }

  // -------------------------------------------------------------------------------------------------
  // 9. Atomic Transaction Rollback on Failure
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 9. Transaction Atomicity & Rollback ---');

  const rollbackUserId = `rollback-user-${crypto.randomUUID()}`;
  await db.prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)').run(
    rollbackUserId, 'Rollback Test User', `${rollbackUserId}@example.com`, 'hash'
  );

  let transactionThrew = false;
  try {
    await db.transaction(async (txClient) => {
      // Step 1: Insert a user skill
      await persistExtractedSkills(txClient, rollbackUserId, [
        { skill: { name: 'Python' }, confidence: 0.9 }
      ]);
      // Step 2: Force critical database failure
      await txClient.query('INSERT INTO non_existent_table_for_rollback_test VALUES (1)');
    });
  } catch (err: any) {
    transactionThrew = true;
  }

  assert(transactionThrew, 'Transaction threw on simulated critical error');

  const rolledBackSkills = await db.prepare('SELECT COUNT(*) as count FROM user_skills WHERE user_id = ?').get(rollbackUserId);
  assert(parseInt((rolledBackSkills as any).count, 10) === 0, 'Transaction rollback verified: 0 user_skills records persisted after failure');

  // Clean up test users
  await db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
  await db.prepare('DELETE FROM users WHERE id = ?').run(rollbackUserId);

  // -------------------------------------------------------------------------------------------------
  // 10. File Buffer & Error Handling
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 10. Buffer Extraction & Error Handling ---');

  const textBuffer = Buffer.from(sampleResume, 'utf-8');
  const bufferText = await extractRawTextFromBuffer(textBuffer, 'text/plain', 'test_resume.txt');
  assert(bufferText.length === sampleResume.length, 'extractRawTextFromBuffer correctly parsed plain text buffer');

  let emptyBufferThrew = false;
  try {
    await extractRawTextFromBuffer(Buffer.from(''), 'text/plain', 'empty.txt');
  } catch (err: any) {
    emptyBufferThrew = true;
  }
  assert(emptyBufferThrew, 'Empty buffer throws descriptive error');

  let unsupportedThrew = false;
  try {
    await extractRawTextFromBuffer(Buffer.from('fake data'), 'image/png', 'photo.png');
  } catch (err: any) {
    unsupportedThrew = true;
  }
  assert(unsupportedThrew, 'Unsupported file format throws error');

  // -------------------------------------------------------------------------------------------------
  // 11. Full Controller API Response & PostgreSQL Persistence (File Upload + Paste + Latest)
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 11. Controller API Response Shape & PostgreSQL Persistence ---');

  const apiUserId = `api-resume-user-${Date.now()}`;
  await db.prepare(`
    INSERT INTO users (id, name, email, password_hash)
    VALUES (?, ?, ?, ?)
  `).run(apiUserId, 'API Resume Tester', `api-resume-${Date.now()}@example.com`, 'hashed');

  const mockResponse = () => {
    const resState: { statusCode: number; body: any } = { statusCode: 200, body: null };
    const res: any = {
      status(code: number) {
        resState.statusCode = code;
        return res;
      },
      json(payload: any) {
        resState.body = payload;
        return res;
      },
    };
    return { res, resState };
  };

  const apiTestResume = `
PIYUSH KUMAR JHA
WORK EXPERIENCE:
Backend Engineering Intern | TechSphere Labs
- Architected RESTful microservices using Node.js, Express.js, TypeScript, and PostgreSQL.
PROJECTS:
AI Career Intelligence Engine
- Built with Next.js, React, Docker, AWS, Python, and Redis.
Distributed E-Commerce API
- Built with JavaScript, Node.js, Express.js, and SQL.
`;

  // 11a. Multipart file upload simulation (req.file)
  const uploadMock = mockResponse();
  await uploadAndParseResume(
    {
      user: { userId: apiUserId, email: 'api-resume@example.com', name: 'API Resume Tester' },
      file: {
        originalname: 'candidate_resume.txt',
        mimetype: 'text/plain',
        size: apiTestResume.length,
        buffer: Buffer.from(apiTestResume, 'utf-8'),
      },
      body: {},
    } as any,
    uploadMock.res
  );

  assert(uploadMock.resState.statusCode === 200, 'uploadAndParseResume (file) returns HTTP 200');
  assert(
    Array.isArray(uploadMock.resState.body?.parsed?.structured?.skills) &&
      uploadMock.resState.body.parsed.structured.skills.length >= 10,
    'API response parsed.structured.skills is populated (>= 10 skills)',
    `Count: ${uploadMock.resState.body?.parsed?.structured?.skills?.length}`
  );
  assert(
    uploadMock.resState.body?.counts?.persisted >= 10 &&
      uploadMock.resState.body?.savedSkillsCount === uploadMock.resState.body?.counts?.persisted,
    'API response counts.persisted and savedSkillsCount reflect persisted skills'
  );
  assert(
    Array.isArray(uploadMock.resState.body?.parsed?.structured?.projects) &&
      uploadMock.resState.body.parsed.structured.projects.length === 2 &&
      Array.isArray(uploadMock.resState.body?.parsed?.structured?.experience) &&
      uploadMock.resState.body.parsed.structured.experience.length === 1,
    'API response parsed.structured.projects and experience are populated alongside skills'
  );

  // 11b. Pasted text simulation (req.body.text)
  const pasteMock = mockResponse();
  await uploadAndParseResume(
    {
      user: { userId: apiUserId, email: 'api-resume@example.com', name: 'API Resume Tester' },
      body: { text: apiTestResume },
    } as any,
    pasteMock.res
  );

  assert(pasteMock.resState.statusCode === 200, 'uploadAndParseResume (paste text) returns HTTP 200');
  assert(
    Array.isArray(pasteMock.resState.body?.parsed?.structured?.skills) &&
      pasteMock.resState.body.parsed.structured.skills.length >= 10,
    'Paste text response parsed.structured.skills is populated'
  );

  // 11c. getLatestResume reflects PostgreSQL user_skills and parsedData.skills
  const latestMock = mockResponse();
  await getLatestResume(
    { user: { userId: apiUserId, email: 'api-resume@example.com', name: 'API Resume Tester' } } as any,
    latestMock.res
  );

  assert(latestMock.resState.statusCode === 200, 'getLatestResume returns HTTP 200');
  assert(
    latestMock.resState.body?.userSkillsCount >= 10,
    'getLatestResume reports >= 10 user_skills persisted in PostgreSQL',
    `userSkillsCount: ${latestMock.resState.body?.userSkillsCount}`
  );
  assert(
    Array.isArray(latestMock.resState.body?.parsedData?.skills) &&
      latestMock.resState.body.parsedData.skills.length >= 10,
    'getLatestResume parsedData.skills contains extracted skills'
  );

  // Clean up API test user (cascades resumes, educations, user_skills)
  await db.prepare('DELETE FROM users WHERE id = ?').run(apiUserId);

  // -------------------------------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------------------------------
  console.log('\n========================================================================================');
  console.log(`🎉 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log('========================================================================================\n');

  await pool.end();
}

runComprehensiveResumeTestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  pool.end().finally(() => process.exit(1));
});
