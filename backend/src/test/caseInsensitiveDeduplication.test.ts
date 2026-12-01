import { pool, migrateCaseInsensitiveSkillDeduplication, transaction } from '../db/database';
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

async function runDeduplicationMigrationTestSuite() {
  console.log('========================================================================================');
  console.log('🛡️ CASE-INSENSITIVE SKILL DEDUPLICATION MIGRATION TEST SUITE (3+ VARIANTS)');
  console.log('========================================================================================\n');

  const client = await pool.connect();
  const testRunId = Date.now();

  // 3 case variants of the same skill:
  const skillVariant1 = `skill-var1-${testRunId}`; // Canonical
  const skillVariant2 = `skill-var2-${testRunId}`; // Duplicate 1
  const skillVariant3 = `skill-var3-${testRunId}`; // Duplicate 2
  const otherSkillId = `skill-other-${testRunId}`;  // Partner for relationships

  const testUserId = `user-dedup-${testRunId}`;
  const testJobId = `job-dedup-${testRunId}`;
  const testCareerId = `career-dedup-${testRunId}`;
  const testSimulationId = `sim-dedup-${testRunId}`;
  const testGhProfileId = `gh-profile-dedup-${testRunId}`;

  // Two duplicate skills where neither was initially canonical
  const noCanonSkill1 = `nocanon-1-${testRunId}`;
  const noCanonSkill2 = `nocanon-2-${testRunId}`;
  const noCanonUserId = `user-nocanon-${testRunId}`;
  const noCanonSimId = `sim-nocanon-${testRunId}`;

  // Blank evidence duplicate skills
  const blankGhProfileId = `gh-blank-${testRunId}`;
  const blankGhUserId = `user-gh-blank-${testRunId}`;
  const blankSkill1 = `blank-skill-1-${testRunId}`;
  const blankSkill2 = `blank-skill-2-${testRunId}`;

  // User skills blank/null evidence test user
  const blankEvidenceUserId = `user-blank-ev-${testRunId}`;

  // Roadmap & roadmap items for remapping & collision safety test
  const testRoadmapId = `roadmap-${testRunId}`;
  const testRoadmapItemId = `roadmap-item-1-${testRunId}`;
  const testRoadmapItemId2 = `roadmap-item-2-${testRunId}`;
  const testRoadmapItemId3 = `roadmap-item-3-${testRunId}`;

  // Skills for testing canonical selection & specific category overriding 'General' (Requirement 5)
  const specificCatSkill1 = `spec-cat-1-${testRunId}`;
  const specificCatSkill2 = `spec-cat-2-${testRunId}`;

  // Unique index test skill
  const uniqueTestSkillId = `skill-idx-${testRunId}`;
  const uniqueTestSkillName = `Dedup_Index_Test_${testRunId}`;

  // Duplicate-only related entity variables (NO canonical row exists beforehand)
  const onlyDupUserId = `user-onlydup-${testRunId}`;
  const onlyDupJobId = `job-onlydup-${testRunId}`;
  const onlyDupCareerId = `career-onlydup-${testRunId}`;
  const onlyDupSimId = `sim-onlydup-${testRunId}`;
  const onlyDupGhUserId = `user-gh-onlydup-${testRunId}`;
  const onlyDupGhProfileId = `gh-profile-onlydup-${testRunId}`;
  const partnerOnlyDupSkillId = `skill-partner-onlydup-${testRunId}`;

  // Custom client savepoint rollback test variables
  const spOuterUserId = `user-sp-outer-${testRunId}`;
  const spSkill1 = `sp-skill-1-${testRunId}`;
  const spSkill2 = `sp-skill-2-${testRunId}`;
  const spSkillName = `SP_Fail_Skill_${testRunId}`;
  const postFailSkillId = `post-fail-skill-${testRunId}`;

  try {
    // -------------------------------------------------------------------------------------------------
    // 0. Verify Database Schema Enforces Unique Constraints Across All 6 Referencing Tables
    // -------------------------------------------------------------------------------------------------
    console.log('--- 0. Verifying Database Schema Unique Constraints ---');
    const uqRes = await client.query(`
      SELECT table_name, constraint_name
      FROM information_schema.table_constraints
      WHERE table_name IN ('user_skills', 'job_skills', 'career_skills', 'skill_relationships', 'what_if_skills', 'github_evidences')
        AND constraint_type = 'UNIQUE'
    `);
    const uqTables = uqRes.rows.map(r => r.table_name);
    assert(uqTables.includes('user_skills'), 'UNIQUE(user_id, skill_id) constraint active on user_skills');
    assert(uqTables.includes('job_skills'), 'UNIQUE(job_id, skill_id) constraint active on job_skills');
    assert(uqTables.includes('career_skills'), 'UNIQUE(career_id, skill_id) constraint active on career_skills');
    assert(uqTables.includes('skill_relationships'), 'UNIQUE(source_skill_id, target_skill_id, relationship_type) active on skill_relationships');
    assert(uqTables.includes('what_if_skills'), 'UNIQUE(simulation_id, skill_id) constraint active on what_if_skills');
    assert(uqTables.includes('github_evidences'), 'UNIQUE(github_profile_id, skill_id) constraint active on github_evidences');

    // -------------------------------------------------------------------------------------------------
    // 1. Setup Test Data With 3 Case Variants & Multi-Row Collisions Across All Tables
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 1. Seeding 3 Case Variants Across All 8 Relational Tables ---');

    // Temporarily drop unique index on lower(name) to allow seeding duplicates for testing
    await client.query('DROP INDEX IF EXISTS idx_skills_lower_name');

    // 1. Skills table: 3 case variants with differing metadata and aliases JSON
    await client.query(`
      INSERT INTO skills (id, name, category, aliases, difficulty, description)
      VALUES
        ($1, 'React_Tri_Test', 'Frontend', '["React", "ReactJS"]', 'Intermediate', 'Canonical React description'),
        ($2, 'react_tri_test', 'Web Framework', '["React.js", "React Native"]', 'Advanced', 'Duplicate 1 description'),
        ($3, 'REACT_TRI_TEST', 'JavaScript UI', '["React 18", "ReactJS"]', 'Expert', 'Duplicate 2 description'),
        ($4, 'NextJs_Other_Skill', 'Fullstack', '["Next.js"]', 'Intermediate', 'Partner skill for relationships'),
        ($5, 'Partner_Only_Dup_Skill', 'Cloud', '["partner-cloud"]', 'Intermediate', 'Partner skill for dup-only relationships')
    `, [skillVariant1, skillVariant2, skillVariant3, otherSkillId, partnerOnlyDupSkillId]);

    // Skills without canonical casing:
    await client.query(`
      INSERT INTO skills (id, name, category, aliases, difficulty, description)
      VALUES
        ($1, 'bun_nocanon_test', 'Runtime', '["bun"]', 'Intermediate', 'Bun lower'),
        ($2, 'BUN_NOCANON_TEST', 'Runtime', '["bun-runtime"]', 'Intermediate', 'Bun upper')
    `, [noCanonSkill1, noCanonSkill2]);

    // Skills for blank evidence preservation test:
    await client.query(`
      INSERT INTO skills (id, name, category, aliases, difficulty, description)
      VALUES
        ($1, 'Rust_Blank_Test', 'Systems', '[]', 'Advanced', 'Rust canonical'),
        ($2, 'rust_blank_test', 'Systems', '[]', 'Advanced', 'Rust duplicate')
    `, [blankSkill1, blankSkill2]);

    // Skills for testing canonical selection & specific category overriding 'General' (Requirement 5)
    await client.query(`
      INSERT INTO skills (id, name, category, aliases, difficulty, description)
      VALUES
        ($1, 'docker_specific_test', 'DevOps', '["docker-ce"]', 'Intermediate', 'Container platform'),
        ($2, 'DOCKER_SPECIFIC_TEST', 'General', '[]', 'Beginner', NULL)
    `, [specificCatSkill1, specificCatSkill2]);

    // 2. User & user_skills (Collision user + Duplicate-only user + Blank evidence user)
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      testUserId, 'Tri User', `${testUserId}@example.com`, 'hash'
    ]);
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      noCanonUserId, 'NoCanon User', `${noCanonUserId}@example.com`, 'hash'
    ]);
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      blankEvidenceUserId, 'Blank Ev User', `${blankEvidenceUserId}@example.com`, 'hash'
    ]);
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      onlyDupUserId, 'Only Dup User', `${onlyDupUserId}@example.com`, 'hash'
    ]);

    await client.query(`
      INSERT INTO user_skills (id, user_id, skill_id, proficiency, confidence, evidence_source)
      VALUES
        -- Collision group (canonical + 2 duplicates)
        ($1, $4, $5, 2, 0.60, 'manual'),
        ($2, $4, $6, 4, 0.85, 'resume'),
        ($3, $4, $7, 5, 0.98, 'github'),
        -- Non-canonical casing pair
        ($8, $9, $10, 3, 0.75, 'resume'),
        ($11, $9, $12, 4, 0.90, 'github'),
        -- Duplicate skills with NULL and whitespace-only evidence sources
        ($13, $14, $15, 2, 0.60, NULL),
        ($16, $14, $17, 4, 0.85, '   '),
        -- Duplicate-only user (NO canonical row existed beforehand)
        ($18, $19, $6, 3, 0.77, 'portfolio_site'),
        ($20, $19, $7, 4, 0.91, 'hackathon_award')
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      testUserId, skillVariant1, skillVariant2, skillVariant3,
      crypto.randomUUID(), noCanonUserId, noCanonSkill1,
      crypto.randomUUID(), noCanonSkill2,
      crypto.randomUUID(), blankEvidenceUserId, blankSkill1,
      crypto.randomUUID(), blankSkill2,
      crypto.randomUUID(), onlyDupUserId,
      crypto.randomUUID()
    ]);

    // 3. Jobs & job_skills (Collision job + Duplicate-only job)
    await client.query(`
      INSERT INTO jobs (id, title, company, location, description, experience_level)
      VALUES
        ($1, 'Tri Job', 'Acme Tech', 'Remote', 'Job description', 'Mid'),
        ($2, 'OnlyDup Job', 'Startup Inc', 'Remote', 'Job description', 'Senior')
    `, [testJobId, onlyDupJobId]);

    await client.query(`
      INSERT INTO job_skills (id, job_id, skill_id, required, importance_weight)
      VALUES
        -- Collision job (canonical + 2 duplicates)
        ($1, $4, $5, 0, 0.50),
        ($2, $4, $6, 1, 0.75),
        ($3, $4, $7, 0, 0.95),
        -- Duplicate-only job (NO canonical row existed beforehand)
        ($8, $9, $6, 0, 0.65),
        ($10, $9, $7, 1, 0.88)
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      testJobId, skillVariant1, skillVariant2, skillVariant3,
      crypto.randomUUID(), onlyDupJobId, crypto.randomUUID()
    ]);

    // 4. Careers & career_skills (Collision career + Duplicate-only career)
    await client.query(`
      INSERT INTO careers (id, name, description)
      VALUES
        ($1, $3, 'Career description'),
        ($2, $4, 'Career description')
    `, [testCareerId, onlyDupCareerId, `Tri_Career_${testRunId}`, `OnlyDup_Career_${testRunId}`]);

    await client.query(`
      INSERT INTO career_skills (id, career_id, skill_id, required, importance_weight)
      VALUES
        -- Collision career (canonical + 2 duplicates)
        ($1, $4, $5, 0, 0.40),
        ($2, $4, $6, 1, 0.70),
        ($3, $4, $7, 1, 0.90),
        -- Duplicate-only career (NO canonical row existed beforehand)
        ($8, $9, $6, 0, 0.55),
        ($10, $9, $7, 1, 0.82)
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      testCareerId, skillVariant1, skillVariant2, skillVariant3,
      crypto.randomUUID(), onlyDupCareerId, crypto.randomUUID()
    ]);

    // 5. what_if_simulations & what_if_skills (Collision simulation + Duplicate-only simulation)
    await client.query(`
      INSERT INTO what_if_simulations (id, user_id, before_score, after_score, delta)
      VALUES
        ($1, $4, 40, 80, 40),
        ($2, $5, 30, 70, 40),
        ($3, $6, 25, 65, 40)
    `, [testSimulationId, noCanonSimId, onlyDupSimId, testUserId, noCanonUserId, onlyDupUserId]);

    await client.query(`
      INSERT INTO what_if_skills (id, simulation_id, skill_id)
      VALUES
        -- Collision simulation
        ($1, $4, $5),
        ($2, $4, $6),
        ($3, $4, $7),
        -- No-canon simulation
        ($8, $9, $10),
        ($11, $9, $12),
        -- Duplicate-only simulation (NO canonical row existed beforehand)
        ($13, $14, $6),
        ($15, $14, $7)
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      testSimulationId, skillVariant1, skillVariant2, skillVariant3,
      crypto.randomUUID(), noCanonSimId, noCanonSkill1,
      crypto.randomUUID(), noCanonSkill2,
      crypto.randomUUID(), onlyDupSimId, crypto.randomUUID()
    ]);

    // 6. github_profiles & github_evidences (Collision profile + Duplicate-only profile)
    await client.query(`
      INSERT INTO github_profiles (id, user_id, username, profile_url)
      VALUES ($1, $2, $3, 'https://github.com/triuser')
    `, [testGhProfileId, testUserId, `triuser_${testRunId}`]);

    await client.query(`
      INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
      VALUES
        ($1, $4, $5, '15 PRs in React core', 0.70),
        ($2, $4, $6, 'Authored custom hooks library', 0.85),
        ($3, $4, $7, 'SSR performance optimization', 0.95)
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      testGhProfileId, skillVariant1, skillVariant2, skillVariant3
    ]);

    // Duplicate-only GitHub profile (NO canonical row existed beforehand)
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      onlyDupGhUserId, 'OnlyDup GH User', `${onlyDupGhUserId}@example.com`, 'hash'
    ]);
    await client.query(`
      INSERT INTO github_profiles (id, user_id, username, profile_url)
      VALUES ($1, $2, $3, 'https://github.com/onlydup')
    `, [onlyDupGhProfileId, onlyDupGhUserId, `onlydup_${testRunId}`]);

    await client.query(`
      INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
      VALUES
        ($1, $3, $4, 'Maintained react-table fork', 0.72),
        ($2, $3, $5, 'Architected micro-frontend React shell', 0.89)
    `, [
      crypto.randomUUID(), crypto.randomUUID(),
      onlyDupGhProfileId, skillVariant2, skillVariant3
    ]);

    // Blank evidence github profile & evidences
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      blankGhUserId, 'Blank User', `${blankGhUserId}@example.com`, 'hash'
    ]);
    await client.query(`
      INSERT INTO github_profiles (id, user_id, username, profile_url)
      VALUES ($1, $2, $3, 'https://github.com/blankuser')
    `, [blankGhProfileId, blankGhUserId, `blankuser_${testRunId}`]);

    await client.query(`
      INSERT INTO github_evidences (id, github_profile_id, skill_id, evidence, confidence)
      VALUES
        ($1, $3, $4, '', 0.50),
        ($2, $3, $5, '   ', 0.85)
    `, [
      crypto.randomUUID(), crypto.randomUUID(),
      blankGhProfileId, blankSkill1, blankSkill2
    ]);

    // 7. learning_resources (Including null-safe exact duplicates and null vs sentinel distinctions)
    await client.query(`
      INSERT INTO learning_resources (id, skill_id, title, type, url, difficulty, estimated_hours)
      VALUES
        ($1, $8, 'React Docs', 'doc', 'https://react.dev/learn', 'Beginner', 10),
        ($2, $9, 'React Duplicate Tutorial', 'course', 'https://react.dev/learn', 'Intermediate', 25),
        ($3, $10, 'React Duplicate Guide', 'guide', 'https://react.dev/learn', 'Advanced', 15),
        ($4, $9, 'React Docs', 'doc', 'https://react.dev/learn', 'Beginner', 6),
        ($5, $10, 'React Docs', 'doc', 'https://react.dev/learn', 'Beginner', 10),
        ($6, $9, 'React Hooks Reference', 'doc', 'https://react.dev/reference', 'Intermediate', 8),
        ($7, $10, 'Fullstack Open Part 1', 'course', 'https://fullstackopen.com/part1', 'Advanced', 30),
        -- Exact duplicate with NULL values across duplicate skills (should consolidate to 1 row)
        ($11, $8, 'React NULL Test', 'doc', 'https://react.dev/null-test', NULL, NULL),
        ($12, $9, 'React NULL Test', 'doc', 'https://react.dev/null-test', NULL, NULL),
        -- NULL difficulty vs empty string difficulty (must NOT be merged; distinct rows)
        ($13, $9, 'React Diff Distinction', 'doc', 'https://react.dev/diff-test', NULL, 12),
        ($14, $10, 'React Diff Distinction', 'doc', 'https://react.dev/diff-test', '', 12),
        -- NULL estimated_hours vs 0 estimated_hours (must NOT be merged; distinct rows)
        ($15, $9, 'React Hours Distinction', 'doc', 'https://react.dev/hours-test', 'Beginner', NULL),
        ($16, $10, 'React Hours Distinction', 'doc', 'https://react.dev/hours-test', 'Beginner', 0)
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      skillVariant1, skillVariant2, skillVariant3,
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()
    ]);

    // 8. skill_relationships: Self-referential + Bidirectional + Duplicate-only
    await client.query(`
      INSERT INTO skill_relationships (id, source_skill_id, target_skill_id, relationship_type, strength)
      VALUES
        -- Self-referential pairs (canonicalize to A -> A, must be eliminated)
        ($1, $5, $6, 'related', 0.80),
        ($2, $6, $7, 'related', 0.90),
        -- Forward collision (A -> B with different strengths)
        ($3, $5, $8, 'complements', 0.70),
        ($4, $6, $8, 'complements', 0.95),
        ($9, $7, $8, 'complements', 0.85),
        -- Reverse collision (B -> A)
        ($10, $8, $6, 'complements', 0.88),
        -- Duplicate-only relationship (NO canonical endpoint existed beforehand)
        ($11, $6, $13, 'depends_on', 0.82),
        ($12, $13, $7, 'enhances', 0.78)
    `, [
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      skillVariant1, skillVariant2, skillVariant3, otherSkillId, crypto.randomUUID(),
      crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID(),
      partnerOnlyDupSkillId
    ]);

    // 9. roadmap_items (Multiple items in same roadmap referencing different case variants)
    await client.query(`
      INSERT INTO roadmaps (id, user_id, target_career_id)
      VALUES ($1, $2, $3)
    `, [testRoadmapId, testUserId, testCareerId]);

    await client.query(`
      INSERT INTO roadmap_items (id, roadmap_id, skill_id, order_index, level, status, estimated_hours, reason, project_idea)
      VALUES
        ($1, $4, $5, 1, 2, 'pending', 25, 'Master React ecosystem', 'Build high-performance web app'),
        ($2, $4, $6, 2, 3, 'in_progress', 40, 'Advanced React Server Components', 'Enterprise Next.js Platform'),
        ($3, $4, $7, 3, 1, 'completed', 10, 'React Core Fundamentals', 'Interactive Counter Component')
    `, [
      testRoadmapItemId, testRoadmapItemId2, testRoadmapItemId3,
      testRoadmapId, skillVariant2, skillVariant3, skillVariant1
    ]);

    console.log('   All 3 variants and multiple collision records successfully seeded.');

    // Assert that canonical and multiple duplicate rows coexist prior to migration in all 6 constrained tables
    const preUserSkills = await client.query('SELECT COUNT(*) as count FROM user_skills WHERE user_id = $1', [testUserId]);
    assert(parseInt(preUserSkills.rows[0].count, 10) === 3, 'Pre-migration: user_skills has 3 conflicting records (canonical + 2 duplicates)');

    const preJobSkills = await client.query('SELECT COUNT(*) as count FROM job_skills WHERE job_id = $1', [testJobId]);
    assert(parseInt(preJobSkills.rows[0].count, 10) === 3, 'Pre-migration: job_skills has 3 conflicting records (canonical + 2 duplicates)');

    const preCareerSkills = await client.query('SELECT COUNT(*) as count FROM career_skills WHERE career_id = $1', [testCareerId]);
    assert(parseInt(preCareerSkills.rows[0].count, 10) === 3, 'Pre-migration: career_skills has 3 conflicting records (canonical + 2 duplicates)');

    const preWhatIfSkills = await client.query('SELECT COUNT(*) as count FROM what_if_skills WHERE simulation_id = $1', [testSimulationId]);
    assert(parseInt(preWhatIfSkills.rows[0].count, 10) === 3, 'Pre-migration: what_if_skills has 3 conflicting records (canonical + 2 duplicates)');

    const preGhEvidences = await client.query('SELECT COUNT(*) as count FROM github_evidences WHERE github_profile_id = $1', [testGhProfileId]);
    assert(parseInt(preGhEvidences.rows[0].count, 10) === 3, 'Pre-migration: github_evidences has 3 conflicting records (canonical + 2 duplicates)');

    const preSkillRels = await client.query(`
      SELECT COUNT(*) as count FROM skill_relationships
      WHERE source_skill_id IN ($1, $2, $3, $4) AND target_skill_id IN ($1, $2, $3, $4)
    `, [skillVariant1, skillVariant2, skillVariant3, otherSkillId]);
    assert(parseInt(preSkillRels.rows[0].count, 10) === 6, 'Pre-migration: skill_relationships has 6 records (2 self-ref, 3 forward, 1 reverse)');

    // -------------------------------------------------------------------------------------------------
    // 2. Execute Aggregation-First Deduplication Migration
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 2. Executing migrateCaseInsensitiveSkillDeduplication() ---');
    const mergedCount = await migrateCaseInsensitiveSkillDeduplication();
    assert(mergedCount >= 3, `Migration executed successfully (${mergedCount} duplicate skill rows merged)`);

    // -------------------------------------------------------------------------------------------------
    // 3. Verify skills Table & Metadata Aggregation
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 3. Verifying Skills Table & Full Aliases Merge ---');

    const canonicalSkillRes = await client.query('SELECT * FROM skills WHERE LOWER(name) = LOWER($1)', ['react_tri_test']);
    assert(canonicalSkillRes.rows.length === 1, 'Exactly one canonical skill remains for react_tri_test');
    assert(canonicalSkillRes.rows[0].id === skillVariant1, 'Canonical skill ID (React_Tri_Test) preserved');
    assert(canonicalSkillRes.rows[0].name === 'React_Tri_Test', 'Canonical capitalization preserved');

    const mergedAliases = JSON.parse(canonicalSkillRes.rows[0].aliases);
    console.log('   Merged aliases in PostgreSQL:', mergedAliases);
    assert(mergedAliases.includes('React'), 'Alias "React" preserved in merged JSON');
    assert(mergedAliases.includes('ReactJS'), 'Alias "ReactJS" preserved in merged JSON');
    assert(mergedAliases.includes('React.js'), 'Alias "React.js" merged from variant 2');
    assert(mergedAliases.includes('React Native'), 'Alias "React Native" merged from variant 2');
    assert(mergedAliases.includes('React 18'), 'Alias "React 18" merged from variant 3');
    assert(mergedAliases.includes('react_tri_test') && mergedAliases.includes('REACT_TRI_TEST'), 'Duplicate skill names incorporated as aliases');

    // Verify all distinct descriptions across duplicate skills are preserved without loss
    assert(
      canonicalSkillRes.rows[0].description.includes('Canonical React description') &&
      canonicalSkillRes.rows[0].description.includes('Duplicate 1 description') &&
      canonicalSkillRes.rows[0].description.includes('Duplicate 2 description'),
      'All distinct descriptions across duplicate skills merged and preserved without loss',
      `Found: ${canonicalSkillRes.rows[0].description}`
    );

    // Check non-canonical duplicate pair merged properly
    const noCanonRes = await client.query('SELECT * FROM skills WHERE LOWER(name) = LOWER($1)', ['bun_nocanon_test']);
    assert(noCanonRes.rows.length === 1, 'Initially non-canonical duplicate pair merged to exactly 1 row');

    // Verify canonical selection: specific category 'DevOps' won over 'General', and description was preserved
    const specCatRes = await client.query('SELECT * FROM skills WHERE LOWER(name) = LOWER($1)', ['docker_specific_test']);
    assert(specCatRes.rows.length === 1, 'Exactly one skill remains for docker_specific_test');
    assert(specCatRes.rows[0].category === 'DevOps', 'Specific category "DevOps" preserved over generic "General"');
    assert(specCatRes.rows[0].description === 'Container platform', 'Description "Container platform" preserved');

    // -------------------------------------------------------------------------------------------------
    // 4. Verify user_skills Pre-Aggregation & Non-Fabrication of Evidence (Requirements 1 & 2)
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 4. Verifying user_skills Aggregation Across 3 Variants ---');

    const userSkillsRes = await client.query('SELECT * FROM user_skills WHERE user_id = $1', [testUserId]);
    assert(userSkillsRes.rows.length === 1, 'Exactly one user_skills record exists for user (no duplicate user_id, skill_id)');
    assert(userSkillsRes.rows[0].skill_id === skillVariant1, 'user_skills points to canonical ID');
    assert(userSkillsRes.rows[0].proficiency === 5, 'Maximum proficiency across all 3 variants (5) preserved', `Found: ${userSkillsRes.rows[0].proficiency}`);
    assert(userSkillsRes.rows[0].confidence === 0.98, 'Maximum confidence across all 3 variants (0.98) preserved', `Found: ${userSkillsRes.rows[0].confidence}`);
    assert(
      userSkillsRes.rows[0].evidence_source.includes('github') && userSkillsRes.rows[0].evidence_source.includes('resume'),
      'Both distinct evidence sources (github, resume) merged and preserved',
      `Found: ${userSkillsRes.rows[0].evidence_source}`
    );

    const noCanonUserSkill = await client.query('SELECT * FROM user_skills WHERE user_id = $1', [noCanonUserId]);
    assert(noCanonUserSkill.rows.length === 1, 'user_skills merged cleanly even when no canonical existed beforehand');
    assert(noCanonUserSkill.rows[0].proficiency === 4, 'Max proficiency (4) preserved for no-canonical user');
    assert(noCanonUserSkill.rows[0].confidence === 0.90, 'Max confidence (0.90) preserved for no-canonical user');

    // Verification of NULL / blank evidence preservation without fabricating 'manual' (Requirement 2)
    const blankEvUserRes = await client.query('SELECT * FROM user_skills WHERE user_id = $1', [blankEvidenceUserId]);
    assert(blankEvUserRes.rows.length === 1, 'Exactly one user_skills record for blank evidence test user');
    assert(blankEvUserRes.rows[0].skill_id === blankSkill1, 'Blank evidence user_skills record points to canonical skill ID');
    assert(blankEvUserRes.rows[0].proficiency === 4, 'Maximum proficiency (4) preserved for blank evidence user_skills');
    assert(blankEvUserRes.rows[0].confidence === 0.85, 'Maximum confidence (0.85) preserved for blank evidence user_skills');
    assert(
      blankEvUserRes.rows[0].evidence_source === null || blankEvUserRes.rows[0].evidence_source === '',
      'Did not fabricate "manual" when all duplicate rows had null/blank evidence',
      `Found: ${blankEvUserRes.rows[0].evidence_source}`
    );

    // Verify duplicate-only user_skills (NO canonical row existed beforehand)
    const onlyDupUserSkill = await client.query('SELECT * FROM user_skills WHERE user_id = $1', [onlyDupUserId]);
    assert(onlyDupUserSkill.rows.length === 1, 'Duplicate-only user_skills preserved exactly 1 record without prior canonical');
    assert(onlyDupUserSkill.rows[0].skill_id === skillVariant1, 'Duplicate-only user_skills remapped to canonical skill ID');
    assert(onlyDupUserSkill.rows[0].proficiency === 4, 'Duplicate-only user_skills max proficiency (4) preserved and recoverable');
    assert(onlyDupUserSkill.rows[0].confidence === 0.91, 'Duplicate-only user_skills max confidence (0.91) preserved and recoverable');
    assert(
      onlyDupUserSkill.rows[0].evidence_source.includes('portfolio_site') && onlyDupUserSkill.rows[0].evidence_source.includes('hackathon_award'),
      'Duplicate-only user_skills all distinct evidence sources preserved and recoverable',
      `Found: ${onlyDupUserSkill.rows[0].evidence_source}`
    );

    // -----------------------------------------------------------------------------------------
    // 5. Verify job_skills & career_skills Pre-Aggregation
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 5. Verifying job_skills & career_skills Aggregation ---');

    const jobSkillsRes = await client.query('SELECT * FROM job_skills WHERE job_id = $1', [testJobId]);
    assert(jobSkillsRes.rows.length === 1, 'Exactly one job_skills record exists');
    assert(jobSkillsRes.rows[0].skill_id === skillVariant1, 'job_skills points to canonical ID');
    assert(jobSkillsRes.rows[0].required === 1, 'Maximum required (1) preserved across 3 variants');
    assert(jobSkillsRes.rows[0].importance_weight === 0.95, 'Maximum importance weight (0.95) preserved across 3 variants');

    // Verify duplicate-only job_skills (NO canonical row existed beforehand)
    const onlyDupJobRes = await client.query('SELECT * FROM job_skills WHERE job_id = $1', [onlyDupJobId]);
    assert(onlyDupJobRes.rows.length === 1, 'Duplicate-only job_skills preserved exactly 1 record without prior canonical');
    assert(onlyDupJobRes.rows[0].skill_id === skillVariant1, 'Duplicate-only job_skills remapped to canonical skill ID');
    assert(onlyDupJobRes.rows[0].required === 1, 'Duplicate-only job_skills max required (1) preserved and recoverable');
    assert(onlyDupJobRes.rows[0].importance_weight === 0.88, 'Duplicate-only job_skills max importance weight (0.88) preserved and recoverable');

    const careerSkillsRes = await client.query('SELECT * FROM career_skills WHERE career_id = $1', [testCareerId]);
    assert(careerSkillsRes.rows.length === 1, 'Exactly one career_skills record exists');
    assert(careerSkillsRes.rows[0].skill_id === skillVariant1, 'career_skills points to canonical ID');
    assert(careerSkillsRes.rows[0].required === 1, 'Maximum required (1) preserved across 3 variants');
    assert(careerSkillsRes.rows[0].importance_weight === 0.90, 'Maximum importance weight (0.90) preserved across 3 variants');

    // Verify duplicate-only career_skills (NO canonical row existed beforehand)
    const onlyDupCareerRes = await client.query('SELECT * FROM career_skills WHERE career_id = $1', [onlyDupCareerId]);
    assert(onlyDupCareerRes.rows.length === 1, 'Duplicate-only career_skills preserved exactly 1 record without prior canonical');
    assert(onlyDupCareerRes.rows[0].skill_id === skillVariant1, 'Duplicate-only career_skills remapped to canonical skill ID');
    assert(onlyDupCareerRes.rows[0].required === 1, 'Duplicate-only career_skills max required (1) preserved and recoverable');
    assert(onlyDupCareerRes.rows[0].importance_weight === 0.82, 'Duplicate-only career_skills max importance weight (0.82) preserved and recoverable');

    // -----------------------------------------------------------------------------------------
    // 6. Verify github_evidences Pre-Aggregation & Preservation
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 6. Verifying github_evidences Aggregation & Evidence Preservation ---');

    const ghEvidencesRes = await client.query('SELECT * FROM github_evidences WHERE github_profile_id = $1', [testGhProfileId]);
    assert(ghEvidencesRes.rows.length === 1, 'Exactly one github_evidences record exists');
    assert(ghEvidencesRes.rows[0].skill_id === skillVariant1, 'github_evidences points to canonical ID');
    assert(ghEvidencesRes.rows[0].confidence === 0.95, 'Maximum confidence across 3 variants (0.95) preserved');
    assert(
      ghEvidencesRes.rows[0].evidence.includes('React core') &&
      ghEvidencesRes.rows[0].evidence.includes('custom hooks') &&
      ghEvidencesRes.rows[0].evidence.includes('performance optimization'),
      'All 3 distinct evidence phrases concatenated and preserved',
      `Found: ${ghEvidencesRes.rows[0].evidence}`
    );

    // Verify duplicate-only github_evidences (NO canonical row existed beforehand)
    const onlyDupGhRes = await client.query('SELECT * FROM github_evidences WHERE github_profile_id = $1', [onlyDupGhProfileId]);
    assert(onlyDupGhRes.rows.length === 1, 'Duplicate-only github_evidences preserved exactly 1 record without prior canonical');
    assert(onlyDupGhRes.rows[0].skill_id === skillVariant1, 'Duplicate-only github_evidences remapped to canonical skill ID');
    assert(onlyDupGhRes.rows[0].confidence === 0.89, 'Duplicate-only github_evidences max confidence (0.89) preserved and recoverable');
    assert(
      onlyDupGhRes.rows[0].evidence.includes('react-table fork') && onlyDupGhRes.rows[0].evidence.includes('micro-frontend React shell'),
      'Duplicate-only github_evidences all distinct evidence texts preserved and recoverable',
      `Found: ${onlyDupGhRes.rows[0].evidence}`
    );

    // Verify blank evidence preservation in github_evidences
    const blankGeRes = await client.query('SELECT * FROM github_evidences WHERE github_profile_id = $1', [blankGhProfileId]);
    assert(blankGeRes.rows.length === 1, 'Exactly one github_evidences record for blank evidence test');
    assert(blankGeRes.rows[0].skill_id === blankSkill1, 'Blank evidence record points to canonical skill ID');
    assert(blankGeRes.rows[0].confidence === 0.85, 'Maximum confidence (0.85) preserved for blank evidence rows');
    assert(
      !blankGeRes.rows[0].evidence.includes('Verified commit evidence'),
      'Did not fabricate "Verified commit evidence" when original evidence was blank'
    );
    assert(
      blankGeRes.rows[0].evidence.trim() === '',
      'Empty/blank evidence preserved appropriately without fabrication'
    );

    // -----------------------------------------------------------------------------------------
    // 7. Verify what_if_skills & learning_resources Collisions
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 7. Verifying what_if_skills & learning_resources Collisions ---');

    const whatIfRes = await client.query('SELECT * FROM what_if_skills WHERE simulation_id = $1', [testSimulationId]);
    assert(whatIfRes.rows.length === 1, 'what_if_skills deduplicated from 3 colliding records to exactly 1 record');
    assert(whatIfRes.rows[0].skill_id === skillVariant1, 'what_if_skills points to canonical ID');

    const noCanonWhatIf = await client.query('SELECT * FROM what_if_skills WHERE simulation_id = $1', [noCanonSimId]);
    assert(noCanonWhatIf.rows.length === 1, 'what_if_skills resolved collision even without prior canonical row');

    const onlyDupWhatIf = await client.query('SELECT * FROM what_if_skills WHERE simulation_id = $1', [onlyDupSimId]);
    assert(onlyDupWhatIf.rows.length === 1, 'Duplicate-only what_if_skills preserved exactly 1 record without prior canonical');
    assert(onlyDupWhatIf.rows[0].skill_id === skillVariant1, 'Duplicate-only what_if_skills remapped to canonical skill ID');

    // Learning resources: URL 'https://react.dev/learn' was seeded with distinct metadata and distinct estimates
    // (including both 10-hour and 6-hour estimates, plus 1 exact duplicate to verify true duplicate consolidation),
    // 2 distinct URLs, and null-safe test suites.
    const lrRes = await client.query('SELECT * FROM learning_resources WHERE skill_id = $1 ORDER BY url, title, estimated_hours', [skillVariant1]);
    assert(lrRes.rows.length === 11, 'learning_resources retains separate rows for distinct estimates and metadata (11 total)', `Found: ${lrRes.rows.length}`);

    // All resources remapped to canonical skill
    assert(lrRes.rows.every((r) => r.skill_id === skillVariant1), 'Every learning resource remapped to canonical skill ID');

    // Find resources by URL 'https://react.dev/learn'
    const learnResources = lrRes.rows.filter((r) => r.url === 'https://react.dev/learn');
    assert(learnResources.length === 4, 'Exactly 4 distinct learning resources preserved for https://react.dev/learn', `Found: ${learnResources.length}`);

    // Verify Row 1: 'React Docs' with 10 hours (Requirement 1 & 4)
    const docs10Res = learnResources.find((r) => r.title === 'React Docs' && r.estimated_hours === 10);
    assert(!!docs10Res, 'Original 10-hour estimate for "React Docs" is preserved and recoverable');
    assert(docs10Res?.type === 'doc', 'Type "doc" preserved for 10-hour React Docs');
    assert(docs10Res?.difficulty === 'Beginner', 'Difficulty "Beginner" preserved for 10-hour React Docs');

    // Verify Row 2: 'React Docs' with 6 hours (Requirement 1 & 4)
    const docs6Res = learnResources.find((r) => r.title === 'React Docs' && r.estimated_hours === 6);
    assert(!!docs6Res, 'Original 6-hour estimate for "React Docs" is preserved and recoverable (not discarded)');
    assert(docs6Res?.type === 'doc', 'Type "doc" preserved for 6-hour React Docs');
    assert(docs6Res?.difficulty === 'Beginner', 'Difficulty "Beginner" preserved for 6-hour React Docs');

    // Verify Row 3: 'React Duplicate Tutorial' (25 hours)
    const tutRes = learnResources.find((r) => r.title === 'React Duplicate Tutorial');
    assert(!!tutRes, 'Distinct resource "React Duplicate Tutorial" is preserved and recoverable');
    assert(tutRes?.type === 'course', 'Type "course" preserved for React Duplicate Tutorial');
    assert(tutRes?.difficulty === 'Intermediate', 'Difficulty "Intermediate" preserved for React Duplicate Tutorial');
    assert(tutRes?.estimated_hours === 25, 'Estimated hours (25) preserved for React Duplicate Tutorial');

    // Verify Row 4: 'React Duplicate Guide' (15 hours)
    const guideRes = learnResources.find((r) => r.title === 'React Duplicate Guide');
    assert(!!guideRes, 'Distinct resource "React Duplicate Guide" is preserved and recoverable');
    assert(guideRes?.type === 'guide', 'Type "guide" preserved for React Duplicate Guide');
    assert(guideRes?.difficulty === 'Advanced', 'Difficulty "Advanced" preserved for React Duplicate Guide');
    assert(guideRes?.estimated_hours === 15, 'Estimated hours (15) preserved for React Duplicate Guide');

    // Verify Distinct URL 1: 'https://react.dev/reference'
    const refRes = lrRes.rows.find((r) => r.url === 'https://react.dev/reference');
    assert(!!refRes, 'Distinct URL "https://react.dev/reference" preserved');
    assert(refRes?.title === 'React Hooks Reference', 'Title preserved for reference resource');
    assert(refRes?.type === 'doc', 'Type "doc" preserved for reference resource');
    assert(refRes?.difficulty === 'Intermediate', 'Difficulty preserved for reference resource');
    assert(refRes?.estimated_hours === 8, 'Estimated hours preserved for reference resource');

    // Verify Distinct URL 2: 'https://fullstackopen.com/part1'
    const fullstackRes = lrRes.rows.find((r) => r.url === 'https://fullstackopen.com/part1');
    assert(!!fullstackRes, 'Distinct URL "https://fullstackopen.com/part1" preserved');
    assert(fullstackRes?.title === 'Fullstack Open Part 1', 'Title preserved for fullstack resource');
    assert(fullstackRes?.type === 'course', 'Type "course" preserved for fullstack resource');
    assert(fullstackRes?.difficulty === 'Advanced', 'Difficulty preserved for fullstack resource');
    assert(fullstackRes?.estimated_hours === 30, 'Estimated hours preserved for fullstack resource');

    // Verify exact duplicate containing NULL values consolidated to exactly 1 row
    const nullRes = lrRes.rows.filter((r) => r.url === 'https://react.dev/null-test');
    assert(nullRes.length === 1, 'Exact duplicate learning resources with NULL values consolidated to exactly 1 record');
    assert(nullRes[0].difficulty === null, 'Preserved exact NULL difficulty (not converted to empty string)');
    assert(nullRes[0].estimated_hours === null, 'Preserved exact NULL estimated_hours (not converted to -1)');

    // Verify NULL difficulty vs empty string difficulty preserved as distinct rows
    const diffRes = lrRes.rows.filter((r) => r.url === 'https://react.dev/diff-test');
    assert(diffRes.length === 2, 'NULL difficulty vs empty string difficulty preserved as 2 distinct records');
    assert(diffRes.some((r) => r.difficulty === null), 'Row with difficulty = NULL is present');
    assert(diffRes.some((r) => r.difficulty === ''), 'Row with difficulty = empty string is present');

    // Verify NULL estimated_hours vs 0 estimated_hours preserved as distinct rows
    const hoursRes = lrRes.rows.filter((r) => r.url === 'https://react.dev/hours-test');
    assert(hoursRes.length === 2, 'NULL estimated_hours vs 0 estimated_hours preserved as 2 distinct records');
    assert(hoursRes.some((r) => r.estimated_hours === null), 'Row with estimated_hours = NULL is present');
    assert(hoursRes.some((r) => r.estimated_hours === 0), 'Row with estimated_hours = 0 is present');

    // -----------------------------------------------------------------------------------------
    // 8. Verify skill_relationships Aggregation & Bidirectional Preservation (Requirement 3)
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 8. Verifying skill_relationships Aggregation & Bidirectionality ---');

    const selfRefCheck = await client.query('SELECT * FROM skill_relationships WHERE source_skill_id = target_skill_id');
    assert(selfRefCheck.rows.length === 0, 'Zero self-referential relationships remain');

    // Both relationship directions between canonical skill and partner skill:
    const complementsForward = await client.query(`
      SELECT * FROM skill_relationships
      WHERE relationship_type = 'complements' AND source_skill_id = $1 AND target_skill_id = $2
    `, [skillVariant1, otherSkillId]);
    assert(complementsForward.rows.length === 1, 'Forward relationship A -> B survived deduplication');
    assert(complementsForward.rows[0].strength === 0.95, 'Maximum strength across forward variants (0.95) preserved');

    const complementsReverse = await client.query(`
      SELECT * FROM skill_relationships
      WHERE relationship_type = 'complements' AND source_skill_id = $1 AND target_skill_id = $2
    `, [otherSkillId, skillVariant1]);
    assert(complementsReverse.rows.length === 1, 'Reverse relationship B -> A survived deduplication (Requirement 3)');
    assert(complementsReverse.rows[0].strength === 0.88, 'Reverse relationship strength (0.88) preserved');

    // Duplicate-only relationship (NO canonical endpoint existed beforehand)
    const dupOnlyForward = await client.query(`
      SELECT * FROM skill_relationships
      WHERE relationship_type = 'depends_on' AND source_skill_id = $1 AND target_skill_id = $2
    `, [skillVariant1, partnerOnlyDupSkillId]);
    assert(dupOnlyForward.rows.length === 1, 'Duplicate-only forward relationship remapped to canonical endpoint without prior canonical');
    assert(dupOnlyForward.rows[0].strength === 0.82, 'Duplicate-only forward relationship strength (0.82) preserved and recoverable');

    const dupOnlyReverse = await client.query(`
      SELECT * FROM skill_relationships
      WHERE relationship_type = 'enhances' AND source_skill_id = $1 AND target_skill_id = $2
    `, [partnerOnlyDupSkillId, skillVariant1]);
    assert(dupOnlyReverse.rows.length === 1, 'Duplicate-only reverse relationship remapped to canonical endpoint without prior canonical');
    assert(dupOnlyReverse.rows[0].strength === 0.78, 'Duplicate-only reverse relationship strength (0.78) preserved and recoverable');

    // -----------------------------------------------------------------------------------------
    // 8.5. Verify roadmap_items Foreign-Key Remapping & Collision Safety
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 8.5. Verifying roadmap_items Foreign-Key Remapping & Collision Safety ---');

    const roadmapItemsRes = await client.query('SELECT * FROM roadmap_items WHERE roadmap_id = $1 ORDER BY order_index ASC', [testRoadmapId]);
    assert(roadmapItemsRes.rows.length === 3, 'All 3 multi-stage roadmap items preserved for same roadmap (no unique constraint collision)');
    assert(roadmapItemsRes.rows.every((r) => r.skill_id === skillVariant1), 'All roadmap items cleanly remapped to canonical skill ID');

    // Verify Item 1 (was referencing duplicate skillVariant2)
    const item1 = roadmapItemsRes.rows.find((r) => r.id === testRoadmapItemId);
    assert(item1?.order_index === 1, 'Roadmap Item 1 order_index (1) intact');
    assert(item1?.level === 2, 'Roadmap Item 1 level (2) intact');
    assert(item1?.status === 'pending', 'Roadmap Item 1 status ("pending") intact');
    assert(item1?.estimated_hours === 25, 'Roadmap Item 1 estimated_hours (25) intact');
    assert(item1?.reason === 'Master React ecosystem', 'Roadmap Item 1 reason intact');
    assert(item1?.project_idea === 'Build high-performance web app', 'Roadmap Item 1 project_idea intact');

    // Verify Item 2 (was referencing duplicate skillVariant3)
    const item2 = roadmapItemsRes.rows.find((r) => r.id === testRoadmapItemId2);
    assert(item2?.order_index === 2, 'Roadmap Item 2 order_index (2) intact');
    assert(item2?.level === 3, 'Roadmap Item 2 level (3) intact');
    assert(item2?.status === 'in_progress', 'Roadmap Item 2 status ("in_progress") intact');
    assert(item2?.estimated_hours === 40, 'Roadmap Item 2 estimated_hours (40) intact');
    assert(item2?.reason === 'Advanced React Server Components', 'Roadmap Item 2 reason intact');
    assert(item2?.project_idea === 'Enterprise Next.js Platform', 'Roadmap Item 2 project_idea intact');

    // Verify Item 3 (was referencing canonical skillVariant1)
    const item3 = roadmapItemsRes.rows.find((r) => r.id === testRoadmapItemId3);
    assert(item3?.order_index === 3, 'Roadmap Item 3 order_index (3) intact');
    assert(item3?.level === 1, 'Roadmap Item 3 level (1) intact');
    assert(item3?.status === 'completed', 'Roadmap Item 3 status ("completed") intact');
    assert(item3?.estimated_hours === 10, 'Roadmap Item 3 estimated_hours (10) intact');
    assert(item3?.reason === 'React Core Fundamentals', 'Roadmap Item 3 reason intact');
    assert(item3?.project_idea === 'Interactive Counter Component', 'Roadmap Item 3 project_idea intact');

    // -----------------------------------------------------------------------------------------
    // 9. Verify CustomClient Savepoint & Transaction Safety
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 9. Verifying customClient Savepoint Safety ---');

    // Call migrateCaseInsensitiveSkillDeduplication with customClient inside an active transaction
    await client.query('BEGIN');
    const customClientResult = await migrateCaseInsensitiveSkillDeduplication(client);
    await client.query('COMMIT');
    assert(customClientResult === 0, 'customClient ran safely within existing transaction via savepoint');

    // Call migrateCaseInsensitiveSkillDeduplication with customClient outside an active transaction (auto-managed transaction)
    const customClientNonTxResult = await migrateCaseInsensitiveSkillDeduplication(client);
    assert(customClientNonTxResult === 0, 'customClient ran safely outside existing transaction (auto-managed transaction)');

    // -----------------------------------------------------------------------------------------
    // 10. Verify Case-Insensitive Unique Index Enforcement
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 10. Verifying Case-Insensitive Unique Index Enforcement ---');

    // Insert test skill with unique name
    await client.query('INSERT INTO skills (id, name, category, aliases) VALUES ($1, $2, $3, $4)', [
      uniqueTestSkillId, uniqueTestSkillName, 'Test', '[]'
    ]);
    assert(true, `Inserted test skill "${uniqueTestSkillName}"`);

    // Attempt to insert another skill with the same name in different casing
    let secondInsertFailedWith23505 = false;
    let secondInsertErrCode = '';
    try {
      await client.query('INSERT INTO skills (id, name, category, aliases) VALUES ($1, $2, $3, $4)', [
        crypto.randomUUID(), uniqueTestSkillName.toLowerCase(), 'Test', '[]'
      ]);
    } catch (err: any) {
      secondInsertErrCode = err.code;
      if (err.code === '23505') {
        secondInsertFailedWith23505 = true;
      }
    }
    assert(
      secondInsertFailedWith23505,
      `Attempt to insert same skill in different casing "${uniqueTestSkillName.toLowerCase()}" fails with error 23505`,
      `Expected code 23505, got: ${secondInsertErrCode}`
    );

    // -----------------------------------------------------------------------------------------
    // 11. Verify customClient Savepoint Rollback on Failure
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 11. Verifying customClient Savepoint Rollback on Failure ---');

    // Start outer transaction
    await client.query('BEGIN');

    // Insert outer user to prove outer transaction state is active
    await client.query('INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)', [
      spOuterUserId, 'Savepoint Outer User', `${spOuterUserId}@example.com`, 'hash'
    ]);

    // Insert duplicate skills within transaction
    await client.query('DROP INDEX IF EXISTS idx_skills_lower_name');
    await client.query('INSERT INTO skills (id, name, category, aliases) VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)', [
      spSkill1, spSkillName, 'Test', '[]',
      spSkill2, spSkillName.toLowerCase(), 'Test', '[]'
    ]);

    // Install trigger that fails specifically on deleting the duplicate skill
    await client.query(`
      CREATE OR REPLACE FUNCTION fail_dedup_savepoint_trigger() RETURNS TRIGGER AS $$
      BEGIN
        RAISE EXCEPTION 'Simulated failure during skill deduplication delete';
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_test_savepoint_fail ON skills;
      CREATE TRIGGER trg_test_savepoint_fail
      BEFORE DELETE ON skills
      FOR EACH ROW
      WHEN (OLD.name = '${spSkillName.toLowerCase()}')
      EXECUTE FUNCTION fail_dedup_savepoint_trigger();
    `);

    let savepointMigrationError: any = null;
    try {
      await migrateCaseInsensitiveSkillDeduplication(client);
    } catch (err: any) {
      savepointMigrationError = err;
    }

    assert(!!savepointMigrationError, 'Migration error was thrown by migrateCaseInsensitiveSkillDeduplication(customClient)');
    assert(
      savepointMigrationError?.message?.includes('Simulated failure during skill deduplication delete'),
      'Original migration error was preserved and re-thrown without being masked',
      `Error message: ${savepointMigrationError?.message}`
    );

    // Verify outer transaction remains active and usable
    const outerCheck = await client.query('SELECT * FROM users WHERE id = $1', [spOuterUserId]);
    assert(outerCheck.rows.length === 1, 'Outer transaction remains usable after savepoint rollback');

    // Verify migration's partial changes were rolled back to savepoint (duplicate skills still exist in transaction)
    const dupSkillsCheck = await client.query('SELECT * FROM skills WHERE LOWER(name) = LOWER($1)', [spSkillName]);
    assert(dupSkillsCheck.rows.length === 2, 'Migration partial changes rolled back to savepoint (duplicate skills preserved)');

    // Caller can continue executing queries and commit successfully
    await client.query('INSERT INTO skills (id, name, category, aliases) VALUES ($1, $2, $3, $4)', [
      postFailSkillId, `Post_Fail_Skill_${testRunId}`, 'Test', '[]'
    ]);
    await client.query('COMMIT');

    // Verify commit succeeded
    const postCommitUser = await client.query('SELECT * FROM users WHERE id = $1', [spOuterUserId]);
    assert(postCommitUser.rows.length === 1, 'Outer transaction committed successfully after savepoint rollback');
    const postCommitSkill = await client.query('SELECT * FROM skills WHERE id = $1', [postFailSkillId]);
    assert(postCommitSkill.rows.length === 1, 'Query executed after migration failure committed successfully');

    // Remove trigger before cleaning up test skills
    await client.query('DROP TRIGGER IF EXISTS trg_test_savepoint_fail ON skills');
    await client.query('DROP FUNCTION IF EXISTS fail_dedup_savepoint_trigger()');

    // -----------------------------------------------------------------------------------------
    // 12. Verify Idempotency & Standalone Transaction Rollback
    // -----------------------------------------------------------------------------------------
    console.log('\n--- 12. Verifying Idempotency & Standalone Transaction Rollback ---');

    // Clean up temporary sp duplicates and re-run deduplication
    await client.query('DELETE FROM skills WHERE LOWER(name) = LOWER($1)', [spSkillName]);
    const secondRun = await migrateCaseInsensitiveSkillDeduplication();
    assert(secondRun === 0, 'Second run performed 0 operations (completely idempotent)');

    // Forced failure and rollback test using standalone transaction helper
    const rbSkillA = `rb-a-${testRunId}`;
    const rbSkillB = `rb-b-${testRunId}`;
    let rollbackThrew = false;
    try {
      await transaction(async (txClient) => {
        await txClient.query('DROP INDEX IF EXISTS idx_skills_lower_name');
        await txClient.query('INSERT INTO skills (id, name, category, aliases) VALUES ($1, $2, $3, $4)', [
          rbSkillA, 'Rollback_Test_A', 'Test', '[]'
        ]);
        await txClient.query('INSERT INTO skills (id, name, category, aliases) VALUES ($1, $2, $3, $4)', [
          rbSkillB, 'rollback_test_a', 'Test', '[]'
        ]);
        // Force error
        await txClient.query('SELECT * FROM non_existent_table_for_rollback_proof');
      });
    } catch {
      rollbackThrew = true;
    }
    assert(rollbackThrew, 'Simulated failure inside transaction threw as expected');

    const rbCheck = await client.query('SELECT * FROM skills WHERE LOWER(name) = LOWER($1)', ['rollback_test_a']);
    assert(rbCheck.rows.length === 0, 'Transaction rollback verified: zero partial records persisted after error');

  } finally {
    // -----------------------------------------------------------------------------------------
    // Cleanup Test Records
    // -----------------------------------------------------------------------------------------
    console.log('\n--- Cleaning up test records ---');
    try {
      await client.query('DROP TRIGGER IF EXISTS trg_test_savepoint_fail ON skills');
      await client.query('DROP FUNCTION IF EXISTS fail_dedup_savepoint_trigger()');
    } catch {
      // Ignore if already dropped
    }

    try {
      await client.query('DELETE FROM roadmaps WHERE id = $1', [testRoadmapId]);
      await client.query('DELETE FROM users WHERE id IN ($1, $2, $3, $4, $5, $6, $7)', [
        testUserId, noCanonUserId, blankGhUserId, spOuterUserId, blankEvidenceUserId, onlyDupUserId, onlyDupGhUserId
      ]);
      await client.query('DELETE FROM jobs WHERE id IN ($1, $2)', [testJobId, onlyDupJobId]);
      await client.query('DELETE FROM careers WHERE id IN ($1, $2)', [testCareerId, onlyDupCareerId]);
      await client.query(`
        DELETE FROM skills WHERE id IN (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        ) OR LOWER(name) = LOWER($16) OR LOWER(name) = LOWER($17) OR LOWER(name) = 'docker_specific_test'
      `, [
        skillVariant1, skillVariant2, skillVariant3, otherSkillId, noCanonSkill1, noCanonSkill2,
        blankSkill1, blankSkill2, uniqueTestSkillId, spSkill1, spSkill2, postFailSkillId,
        specificCatSkill1, specificCatSkill2, partnerOnlyDupSkillId,
        uniqueTestSkillName, spSkillName
      ]);
      await client.query('CREATE UNIQUE INDEX IF NOT EXISTS idx_skills_lower_name ON skills (LOWER(name))');
    } catch (cleanupErr) {
      console.error('Error during cleanup:', cleanupErr);
    }
    client.release();
  }

  // -----------------------------------------------------------------------------------------
  // Summary
  // -----------------------------------------------------------------------------------------
  console.log('\n========================================================================================');
  console.log(`🎉 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED`);
  console.log('========================================================================================\n');

  await pool.end();
}

runDeduplicationMigrationTestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  pool.end().finally(() => process.exit(1));
});
