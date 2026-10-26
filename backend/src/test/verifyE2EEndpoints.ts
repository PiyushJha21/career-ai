import assert from 'node:assert/strict';
import Database from 'better-sqlite3';

const BASE_URL = 'http://localhost:5001';

async function runApiVerification() {
  console.log('========================================================================');
  console.log('🌐 LIVE END-TO-END VERIFICATION: JOB MATCHING, DSR & TF-IDF FALLBACK');
  console.log('========================================================================\n');

  // 1. Health check
  console.log('1️⃣ Checking Health Endpoint (/api/health)...');
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  const healthJson: any = await healthRes.json();
  console.log('   Health response:', JSON.stringify(healthJson));
  assert.strictEqual(healthRes.status, 200);
  assert.strictEqual(healthJson.status, 'online');
  assert.ok(healthJson.aiModel.includes('all-MiniLM-L6-v2'));
  console.log('   ✅ Health endpoint online with active all-MiniLM-L6-v2 model');

  // 2. Register a dedicated test user for controlled evaluation
  console.log('\n2️⃣ Creating Clean Test User (test-dsr@example.com)...');
  const testEmail = `test-dsr-${Date.now()}@example.com`;
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Marcus Vance Test',
      email: testEmail,
      password: 'TestPassword123!',
    }),
  });
  const regJson: any = await regRes.json();
  assert.strictEqual(regRes.status, 201);
  const token = regJson.token;
  const userId = regJson.user.id;
  console.log(`   ✅ Test user created: ${userId} (${testEmail})`);

  try {
    // 3. Upload Marcus Vance resume text (from Q3-PAIR-2 benchmark)
    console.log('\n3️⃣ Uploading Candidate Resume with Conceptual Paraphrase Profile...');
    const marcusResumeText = `
      Marcus Vance - Lead Frontend Engineer
      Summary: Digital experience architect skilled in crafting browser presentation tiers, declarative view hierarchies, fluid aesthetic layouts, and interactive client user journeys.
      Skills: React, Next.js, TypeScript, Tailwind CSS, JavaScript.
      Experience: Engineered rich browser software surfaces with modular presentation components. Minimized client reflow latency and achieved instantaneous screen repaint benchmarks.
    `.trim();

    const resumeRes = await fetch(`${BASE_URL}/api/resume/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: marcusResumeText }),
    });
    const resumeJson: any = await resumeRes.json();
    assert.strictEqual(resumeRes.status, 200);
    console.log(`   ✅ Resume uploaded & parsed: ${resumeJson.parsed.extractedSkills.length} skills auto-saved to candidate profile`);

    // ----------------------------------------------------------------------------------
    // Test Scenario 1: Relevant Paraphrase with High Semantic Sim (>=0.70) & Skill >= 50%
    // ----------------------------------------------------------------------------------
    console.log('\n4️⃣ Test Scenario 1: Relevant Paraphrase (Triggering Dynamic Semantic Rescue)...');
    const jdParaphrase = {
      title: 'Client Interface Architect (Web Presentation)',
      description: `
        Role: Client Interface Architect.
        Company: Canvas Creative.
        Description: Seeking an architect to lead browser viewport development. Build intuitive screen interactions, implement declarative view templates, streamline client-side state transitions, and deliver visually stunning user-facing software.
        Requirements: React, JavaScript, and UI/UX Design principles.
      `.trim(),
    };

    const res1 = await fetch(`${BASE_URL}/api/jobs/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(jdParaphrase),
    });

    const json1: any = await res1.json();
    assert.strictEqual(res1.status, 200);
    const m1 = json1.matchResult;
    const xai1 = json1.explanation;

    console.log('   API Response Summary:');
    console.log(`     - Final Compatibility Score:   ${m1.overallScore}%`);
    console.log(`     - Structured Skill Score:      ${m1.skillMatchScore}%`);
    console.log(`     - Semantic Text Similarity:    ${m1.semanticTextSimilarity}`);
    console.log(`     - Semantic Method:             ${m1.semanticMethod}`);
    console.log(`     - Hybrid Weighting Applied:    ${m1.hybridWeightingApplied}`);
    console.log(`     - XAI Formula Documented:      ${xai1.transparencyFormula}`);

    // Assertions for Scenario 1:
    assert.ok(m1.skillMatchScore >= 50, `Skill score should be >= 50%, got ${m1.skillMatchScore}%`);
    assert.ok(m1.semanticTextSimilarity >= 0.70, `Semantic sim should be >= 0.70, got ${m1.semanticTextSimilarity}`);
    assert.strictEqual(m1.hybridWeightingApplied, 'dynamic_semantic_rescue', 'Must trigger dynamic_semantic_rescue');

    // Mathematically verify formula: round(skill * 0.45 + sem * 100 * 0.55)
    const expectedScore1 = Math.round(m1.skillMatchScore * 0.45 + m1.semanticTextSimilarity * 100 * 0.55);
    assert.strictEqual(m1.overallScore, expectedScore1, `Score must equal DSR formula: expected ${expectedScore1}, got ${m1.overallScore}`);
    assert.ok(m1.overallScore >= 65, `Candidate must achieve interview qualification (>= 65%), got ${m1.overallScore}%`);
    console.log(`     ✅ DSR formula mathematically verified: round(${m1.skillMatchScore} * 0.45 + ${m1.semanticTextSimilarity * 100} * 0.55) = ${expectedScore1}% (>= 65% Threshold)`);

    // Verify XAI explanation agreement
    assert.strictEqual(xai1.overallScore, m1.overallScore, 'XAI score must agree with match result');
    assert.ok(xai1.transparencyFormula.includes('DynamicRescue'), 'XAI formula must document DynamicRescue');
    console.log('     ✅ XAI transparency formula and score strictly agree with API match response');

    // ----------------------------------------------------------------------------------
    // Test Scenario 2: Clearly Irrelevant Job Description
    // ----------------------------------------------------------------------------------
    console.log('\n5️⃣ Test Scenario 2: Clearly Irrelevant Job Description...');
    const jdIrrelevant = {
      title: 'Lead Clinical Trial Quality Auditor',
      description: `
        Auditing phase III pharmaceutical human clinical drug trials according to International Council for Harmonisation (ICH)
        and Good Clinical Practice (GCP) guidelines. Monitoring investigational medical product dispensation, patient informed consent forms,
        adverse drug reaction logs, and FDA Title 21 CFR compliance inspections.
      `.trim(),
    };

    const res2 = await fetch(`${BASE_URL}/api/jobs/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(jdIrrelevant),
    });

    const json2: any = await res2.json();
    assert.strictEqual(res2.status, 200);
    const m2 = json2.matchResult;
    const xai2 = json2.explanation;

    console.log('   API Response Summary:');
    console.log(`     - Final Compatibility Score:   ${m2.overallScore}%`);
    console.log(`     - Structured Skill Score:      ${m2.skillMatchScore}%`);
    console.log(`     - Semantic Text Similarity:    ${m2.semanticTextSimilarity}`);
    console.log(`     - Hybrid Weighting Applied:    ${m2.hybridWeightingApplied}`);

    // Assertions for Scenario 2
    assert.ok(m2.overallScore <= 10, `Irrelevant job must score <= 10%, got ${m2.overallScore}%`);
    assert.strictEqual(m2.skillMatchScore, 0, `Skill match must be 0% for healthcare auditing`);
    assert.ok(m2.semanticTextSimilarity < 0.25, `Semantic similarity must be low (< 0.25), got ${m2.semanticTextSimilarity}`);
    assert.strictEqual(m2.hybridWeightingApplied, 'standard_75_25', 'Must not trigger DSR');
    console.log('     ✅ Irrelevant job safely rejected with minimal score and no false activation');

    // ----------------------------------------------------------------------------------
    // Test Scenario 3: Relevant Exact Match Job
    // ----------------------------------------------------------------------------------
    console.log('\n6️⃣ Test Scenario 3: Relevant Exact Match Job...');
    const jdExact = {
      title: 'Senior Frontend React Developer',
      description: `
        Looking for a skilled Senior Frontend Developer to build customer-facing web interfaces.
        Must possess deep expertise in React, Next.js, TypeScript, JavaScript, and Tailwind CSS.
        The role entails architecting reusable UI component libraries, optimizing page render speed,
        and translating design mockups into pixel-perfect responsive web designs.
      `.trim(),
    };

    const res3 = await fetch(`${BASE_URL}/api/jobs/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(jdExact),
    });

    const json3: any = await res3.json();
    assert.strictEqual(res3.status, 200);
    const m3 = json3.matchResult;

    console.log('   API Response Summary:');
    console.log(`     - Final Compatibility Score:   ${m3.overallScore}%`);
    console.log(`     - Structured Skill Score:      ${m3.skillMatchScore}%`);
    console.log(`     - Semantic Text Similarity:    ${m3.semanticTextSimilarity}`);
    console.log(`     - Hybrid Weighting Applied:    ${m3.hybridWeightingApplied}`);

    // Assertions for Scenario 3
    assert.ok(m3.overallScore >= 80, `Exact match must score >= 80%, got ${m3.overallScore}%`);
    assert.ok(m3.skillMatchScore >= 80, `Exact match skill score must be >= 80%, got ${m3.skillMatchScore}%`);
    console.log('     ✅ Exact match preserved with strong compatibility score');

    // ----------------------------------------------------------------------------------
    // Test Scenario 4: TF-IDF Fallback Verification
    // ----------------------------------------------------------------------------------
    console.log('\n7️⃣ Test Scenario 4: Testing TF-IDF Fallback When Neural Model Is Unavailable...');
    const { computeSemanticOrTfIdfSimilarity } = await import('../ai/embeddingService');
    const { matchSkillProfile } = await import('../ai/vectorMatcher');

    // When neural model fails / returns null (simulated with empty string or direct fallback)
    const fallbackRes = await computeSemanticOrTfIdfSimilarity('', 'Backend Node.js Engineer');
    console.log(`     - Empty input fallback method: ${fallbackRes.method}, similarity: ${fallbackRes.similarity}`);
    assert.strictEqual(fallbackRes.method, 'tf-idf-fallback');
    assert.strictEqual(fallbackRes.similarity, 0);

    // Call matchSkillProfile with explicit tf-idf-fallback
    const tfidfMatch = matchSkillProfile(
      [{ name: 'React', category: 'Frontend', proficiency: 5, confidence: 0.9 }],
      [{ name: 'React', category: 'Frontend', required: true, importanceWeight: 1.0 }],
      'React frontend developer',
      'React frontend engineer',
      0.35,
      'tf-idf-fallback'
    );

    console.log(`     - TF-IDF Fallback Match Score: ${tfidfMatch.overallScore}% (Method: ${tfidfMatch.semanticMethod}, Weighting: ${tfidfMatch.hybridWeightingApplied})`);
    assert.strictEqual(tfidfMatch.semanticMethod, 'tf-idf-fallback');
    assert.strictEqual(tfidfMatch.hybridWeightingApplied, 'standard_75_25');
    assert.ok(tfidfMatch.overallScore > 0 && tfidfMatch.overallScore <= 100);
    console.log('     ✅ TF-IDF fallback gracefully executes with standard 75/25 weighting');

  } finally {
    // Clean up test user from SQLite
    console.log('\n8️⃣ Cleaning up test records from database...');
    const db = new Database('dev.db');
    db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM resumes WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    console.log('   ✅ Test user and temporary records cleanly removed');
  }

  console.log('\n========================================================================');
  console.log('🏁 ALL LIVE API & MATHEMATICAL VERIFICATIONS PASSED (100%)');
  console.log('========================================================================\n');
}

runApiVerification().catch((err) => {
  console.error('❌ E2E verification failed:', err);
  process.exit(1);
});
