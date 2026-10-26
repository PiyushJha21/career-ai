import assert from 'node:assert/strict';
import { matchSkillProfile, matchSkillProfileAsync } from '../ai/vectorMatcher';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { computeSemanticOrTfIdfSimilarity } from '../ai/embeddingService';
import { evaluationDataset, EvaluationPair } from './evaluationDataset';

console.log('================================================================');
console.log('🧪 Career.AI Hybrid Matching & Dynamic Weighting Regression Suite');
console.log('================================================================\n');

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`✅ [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(`   Error: ${err.message}`);
    failed++;
  }
}

async function runAsyncTest(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    console.log(`✅ [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(`   Error: ${err.message}`);
    failed++;
  }
}

async function runSuite() {
  // ----------------------------------------------------------------------
  // Test 1: Regression on previously observed paraphrase case (Q3-PAIR-2)
  // ----------------------------------------------------------------------
  console.log('\n--- Test Group 1: Previously Observed Paraphrase Case ---');

  await runAsyncTest('Paraphrase Case Q3-PAIR-2: High semantic similarity rescues candidate to >= 65%', async () => {
    const pair = evaluationDataset.find((p: EvaluationPair) => p.id === 'Q3-PAIR-2-PARAPHRASE');
    assert.ok(pair, 'Q3-PAIR-2-PARAPHRASE must exist in evaluation dataset');

    const candidateSkills = extractSkillsFromText(pair.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence,
    }));
    const result = await matchSkillProfileAsync(
      candidateSkills,
      pair.targetSkills,
      pair.resumeText,
      pair.jobText
    );

    console.log(`     - Resume: ${pair.candidateName}`);
    console.log(`     - Job Title: ${pair.jobTitle}`);
    console.log(`     - Skill Match: ${result.skillMatchScore}%`);
    console.log(`     - Neural Similarity: ${result.semanticTextSimilarity}`);
    console.log(`     - Overall Hybrid Score: ${result.overallScore}% (Threshold: 65%)`);

    // Verify raw conditions
    assert.ok(result.skillMatchScore >= 50, `Skill score should be >= 50%, got ${result.skillMatchScore}%`);
    assert.ok(result.semanticTextSimilarity >= 0.70, `Semantic similarity should be >= 0.70, got ${result.semanticTextSimilarity}`);

    // Verify the candidate is rescued across the 65% interview threshold
    assert.ok(
      result.overallScore >= 65,
      `Paraphrase candidate must achieve >= 65% interview readiness under dynamic rescue, but got ${result.overallScore}%`
    );
  });

  // ----------------------------------------------------------------------
  // Test 2: Clearly Irrelevant Job Descriptions (Must score <= 10%)
  // ----------------------------------------------------------------------
  console.log('\n--- Test Group 2: Clearly Irrelevant Job Descriptions ---');

  await runAsyncTest('Irrelevant Role 1: Full-Stack Developer vs Clinical Trial Auditor', async () => {
    const devSkills = [
      { name: 'React', category: 'Frontend', proficiency: 5, confidence: 0.95 },
      { name: 'TypeScript', category: 'Programming Language', proficiency: 4, confidence: 0.9 },
      { name: 'Node.js', category: 'Backend', proficiency: 4, confidence: 0.9 },
      { name: 'Express.js', category: 'Backend', proficiency: 4, confidence: 0.85 },
      { name: 'PostgreSQL', category: 'Database', proficiency: 3, confidence: 0.8 },
      { name: 'CSS', category: 'Frontend', proficiency: 4, confidence: 0.85 },
    ];

    const auditorSkills = [
      { name: 'Clinical Research', category: 'Healthcare', required: true, importanceWeight: 1.0 },
      { name: 'GCP Guidelines', category: 'Healthcare', required: true, importanceWeight: 0.95 },
      { name: 'FDA Regulations', category: 'Compliance', required: true, importanceWeight: 0.9 },
      { name: 'Protocol Compliance', category: 'Healthcare', required: false, importanceWeight: 0.8 },
    ];

    const devText = `
      Piyush Jha - Full-Stack Software Engineer
      Specializing in React, TypeScript, Node.js, Express microservices, and PostgreSQL database performance tuning.
      Built modern responsive single-page web applications with Tailwind CSS and Next.js.
    `;

    const auditorText = `
      Senior Clinical Trial Quality Auditor
      Auditing multicenter pharmaceutical phase II-III clinical trials for GCP and FDA CFR compliance.
      Monitoring institutional review board submissions, adverse event documentation, and patient safety protocols.
    `;

    const result = await matchSkillProfileAsync(devSkills, auditorSkills, devText, auditorText);
    console.log(`     - Dev vs Clinical Trial Score: ${result.overallScore}% (Skill: ${result.skillMatchScore}%, Semantic: ${result.semanticTextSimilarity})`);

    assert.ok(result.overallScore <= 10, `Completely irrelevant pair must score <= 10%, got ${result.overallScore}%`);
    assert.strictEqual(result.skillMatchScore, 0, `Skill match must be 0%`);
    assert.ok(result.semanticTextSimilarity < 0.25, `Semantic similarity must be low (< 0.25), got ${result.semanticTextSimilarity}`);
  });

  await runAsyncTest('Irrelevant Role 2: Full-Stack Developer vs Civil Structural Engineer', async () => {
    const devSkills = [
      { name: 'React', category: 'Frontend', proficiency: 5, confidence: 0.95 },
      { name: 'TypeScript', category: 'Programming Language', proficiency: 4, confidence: 0.9 },
      { name: 'Node.js', category: 'Backend', proficiency: 4, confidence: 0.9 },
    ];

    const civilSkills = [
      { name: 'AutoCAD', category: 'Engineering', required: true, importanceWeight: 1.0 },
      { name: 'Structural Analysis', category: 'Engineering', required: true, importanceWeight: 0.95 },
      { name: 'Concrete Design', category: 'Civil', required: true, importanceWeight: 0.9 },
      { name: 'Seismic Engineering', category: 'Civil', required: false, importanceWeight: 0.8 },
    ];

    const devText = 'Full-stack software developer building TypeScript web APIs and modern React frontends';
    const civilText = 'Civil structural engineer calculating reinforced concrete beam tension, foundation seismic loads, and steel truss deflection';

    const result = await matchSkillProfileAsync(devSkills, civilSkills, devText, civilText);
    console.log(`     - Dev vs Civil Engineer Score: ${result.overallScore}% (Skill: ${result.skillMatchScore}%, Semantic: ${result.semanticTextSimilarity})`);

    assert.ok(result.overallScore <= 10, `Civil engineering role must score <= 10%, got ${result.overallScore}%`);
    assert.strictEqual(result.skillMatchScore, 0, `Skill match must be 0%`);
    assert.ok(result.semanticTextSimilarity < 0.25, `Semantic similarity must be low (< 0.25), got ${result.semanticTextSimilarity}`);
  });

  // ----------------------------------------------------------------------
  // Test 3: Hard Negative / Polysemy Rejection
  // ----------------------------------------------------------------------
  console.log('\n--- Test Group 3: Hard Negative & Polysemy Guardrails ---');

  await runAsyncTest('Polysemy: PR Specialist using "React" colloquially cannot qualify for Frontend React Role', async () => {
    // Candidate in PR who says "Reacted to customer complaints" and "Crisis Reaction Management"
    const prSkills = [
      { name: 'Crisis Communication', category: 'Marketing', proficiency: 4, confidence: 0.9 },
      { name: 'Public Relations', category: 'Marketing', proficiency: 5, confidence: 0.95 },
      { name: 'Media Relations', category: 'Marketing', proficiency: 4, confidence: 0.85 },
    ];

    const frontendSkills = [
      { name: 'React', category: 'Frontend', required: true, importanceWeight: 1.0 },
      { name: 'TypeScript', category: 'Programming Language', required: true, importanceWeight: 0.9 },
      { name: 'Next.js', category: 'Frontend', required: true, importanceWeight: 0.85 },
      { name: 'Redux', category: 'Frontend', required: false, importanceWeight: 0.75 },
    ];

    const prText = `
      Public Relations Manager. Specialized in rapid crisis management: reacting immediately to viral brand incidents.
      Proactively reacted to negative social media press and coordinated stakeholder reaction statements.
    `;

    const jobText = `
      Senior Frontend Developer with React and TypeScript.
      Architect scalable component hierarchies using React, Redux state management, and Next.js SSR.
    `;

    const result = await matchSkillProfileAsync(prSkills, frontendSkills, prText, jobText);
    console.log(`     - PR "reacting" vs React Frontend Score: ${result.overallScore}% (Skill: ${result.skillMatchScore}%, Semantic: ${result.semanticTextSimilarity})`);

    assert.ok(result.overallScore < 30, `PR candidate must score < 30% for Frontend Engineer role, got ${result.overallScore}%`);
    assert.strictEqual(result.skillMatchScore, 0, `PR candidate must have 0% structured technical skill match`);
  });

  // ----------------------------------------------------------------------
  // Test 4: Exact Match Preservation
  // ----------------------------------------------------------------------
  console.log('\n--- Test Group 4: Exact Matches Remain Strong ---');

  await runAsyncTest('Exact Match: High-competency candidates maintain strong scores (>= 80%)', async () => {
    const pair = evaluationDataset.find((p: EvaluationPair) => p.id === 'Q1-PAIR-1-EXACT');
    assert.ok(pair, 'Q1-PAIR-1-EXACT must exist');

    const candidateSkills = extractSkillsFromText(pair.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence,
    }));
    const result = await matchSkillProfileAsync(
      candidateSkills,
      pair.targetSkills,
      pair.resumeText,
      pair.jobText
    );

    console.log(`     - Exact match score: ${result.overallScore}% (Skill: ${result.skillMatchScore}%, Semantic: ${result.semanticTextSimilarity})`);
    assert.ok(result.overallScore >= 80, `Exact match must remain >= 80%, got ${result.overallScore}%`);
  });

  // ----------------------------------------------------------------------
  // Summary
  // ----------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`🏁 Regression Suite Completed: ${passed} passed, ${failed} failed.`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runSuite().catch((err) => {
  console.error('Fatal regression suite error:', err);
  process.exit(1);
});
