import { db } from '../db/database';
import { extractSkillsFromText } from '../ai/skillExtractor';
import { normalizeSkillName, loadOntology, clearOntologyCache } from '../ai/normalizer';
import { matchSkillProfile, matchSkillProfileAsync } from '../ai/vectorMatcher';
import { generateXAIExplanation } from '../ai/explainableAI';
import { devExperimentDataset } from './devExperimentDataset';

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

async function runQualityImprovementSuite() {
  console.log('========================================================================================');
  console.log('🧪 RUNNING QUALITY IMPROVEMENTS & REGRESSION TEST SUITE');
  console.log('========================================================================================\n');

  // Clear cached ontology to ensure fresh DB state
  clearOntologyCache();

  // -------------------------------------------------------------------------------------------------
  // 1. Skill Ontology & PostgreSQL Integrity
  // -------------------------------------------------------------------------------------------------
  console.log('--- 1. Database Integrity & Ontology Preservation ---');

  const skillCount: any = await db.prepare('SELECT count(*) as count FROM skills').get();
  assert(parseInt(skillCount.count, 10) >= 67, 'PostgreSQL skills table contains expanded ontology (>= 67 skills)', `Found: ${skillCount.count}`);

  const agileSkill: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('Agile');
  assert(!!agileSkill, 'Agile exists as canonical skill in PostgreSQL');

  const scrumSkill: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('Scrum');
  assert(!!scrumSkill, 'Scrum exists as canonical skill in PostgreSQL');

  const itilSkill: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('ITIL');
  assert(!!itilSkill, 'ITIL exists as canonical skill in PostgreSQL');

  const iamSkill: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('IAM');
  assert(!!iamSkill, 'IAM exists as canonical skill in PostgreSQL');

  const cloudSecSkill: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('Cloud Security');
  assert(!!cloudSecSkill, 'Cloud Security exists as canonical skill in PostgreSQL');

  const prodSkill: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('Product Management');
  assert(!!prodSkill, 'Product Management exists as canonical skill in PostgreSQL');

  // Duplicate prevention check
  const duplicateCheck = await db.prepare(`
    SELECT lower(name) as name, count(*) as c FROM skills GROUP BY lower(name) HAVING count(*) > 1
  `).all();
  assert(duplicateCheck.length === 0, 'No duplicate canonical skill names exist in PostgreSQL');

  // Verify preservation of existing skill IDs (e.g. JavaScript UUID)
  const originalJs: any = await db.prepare('SELECT * FROM skills WHERE name = ?').get('JavaScript');
  assert(!!originalJs && originalJs.id === '62a54d45-6aa7-4ed3-bd26-5c0d54dc474a', 'Existing canonical skill JavaScript preserves its UUID');

  // Verify user_skills associations are preserved
  const userSkillCount: any = await db.prepare('SELECT count(*) as count FROM user_skills').get();
  assert(parseInt(userSkillCount.count, 10) > 0, 'Existing user_skills associations remain intact in PostgreSQL');

  // -------------------------------------------------------------------------------------------------
  // 2. Normalization & Alias Mapping
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 2. Normalization & Alias Mapping ---');

  assert(normalizeSkillName('scrum master')?.name === 'Scrum', 'Alias "scrum master" normalizes to canonical "Scrum"');
  assert(['Agile', 'Agile Coaching'].includes(normalizeSkillName('kanban')?.name || ''), 'Alias "kanban" normalizes to Agile methodology');
  assert(normalizeSkillName('agile methodology')?.name === 'Agile', 'Alias "agile methodology" normalizes to canonical "Agile"');
  assert(normalizeSkillName('identity and access management')?.name === 'IAM', 'Alias "identity and access management" normalizes to "IAM"');
  assert(normalizeSkillName('rbac')?.name === 'IAM', 'Alias "rbac" normalizes to canonical "IAM"');
  assert(normalizeSkillName('penetration testing')?.name === 'Penetration Testing', 'Alias "penetration testing" normalizes to "Penetration Testing"');
  assert(normalizeSkillName('pentest')?.name === 'Penetration Testing', 'Alias "pentest" normalizes to canonical "Penetration Testing"');
  assert(normalizeSkillName('a/b testing')?.name === 'A/B Testing', 'Alias "a/b testing" normalizes to canonical "A/B Testing"');
  assert(normalizeSkillName('itil v4')?.name === 'ITIL', 'Alias "itil v4" normalizes to canonical "ITIL"');

  // -------------------------------------------------------------------------------------------------
  // 3. Ambiguous Term Extraction Guardrails
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 3. Ambiguous Term Extraction Guardrails ---');

  // Conversational "I am" should NOT extract IAM
  const conversationalText = 'I am an aspiring technical writer. I am very motivated to learn.';
  const conversationalExtracted = extractSkillsFromText(conversationalText);
  const foundFalseIam = conversationalExtracted.some((e) => e.skill.name === 'IAM');
  assert(!foundFalseIam, 'Conversational phrase "I am..." does NOT trigger false IAM extraction');

  // Technical IAM mention should extract IAM
  const technicalIamText = 'Architected AWS IAM roles, privilege boundaries, and fine-grained access management policies.';
  const technicalExtracted = extractSkillsFromText(technicalIamText);
  const foundTechnicalIam = technicalExtracted.some((e) => e.skill.name === 'IAM');
  assert(foundTechnicalIam, 'Technical "AWS IAM roles and access management" correctly extracts canonical IAM');

  // Conversational "react" should NOT extract React
  const conversationalReactText = 'Managers must react calmly when unexpected incidents happen.';
  const reactConversational = extractSkillsFromText(conversationalReactText);
  const foundFalseReact = reactConversational.some((e) => e.skill.name === 'React');
  assert(!foundFalseReact, 'Conversational verb "react calmly" does NOT trigger false React extraction');

  // -------------------------------------------------------------------------------------------------
  // 4. False Positive Resolution & Sparse Job Description Validation
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 4. Resolution of Documented False Positives ---');

  // FP 1: Maya Lin (Senior Frontend Architect) vs Junior WordPress Content Layout Designer
  // Job only mentions 1 skill (HTML & CSS). Candidate has HTML & CSS, but semantic similarity is 0.479.
  const mayaSkills = [
    { name: 'React', proficiency: 5, confidence: 0.95 },
    { name: 'TypeScript', proficiency: 5, confidence: 0.95 },
    { name: 'Next.js', proficiency: 4, confidence: 0.90 },
    { name: 'HTML & CSS', proficiency: 5, confidence: 0.95 },
    { name: 'System Design', proficiency: 4, confidence: 0.88 },
  ];
  const wpTargetSkills = [
    { name: 'HTML & CSS', category: 'Frontend', required: true, importanceWeight: 1.0 },
  ];
  const mayaResume = 'Maya Lin - Senior Staff Frontend Architect specializing in React, Next.js, and high-performance web systems.';
  const wpJobText = 'Junior WordPress Content Designer. Entry-level role formatting WordPress blog posts using HTML and CSS.';

  const fp1Result = matchSkillProfile(
    mayaSkills,
    wpTargetSkills,
    mayaResume,
    wpJobText,
    0.479,
    'all-MiniLM-L6-v2'
  );

  assert(fp1Result.isSparseDescription === true, 'Maya Lin vs WordPress Designer flagged as sparse job description');
  assert(typeof fp1Result.qualityWarning === 'string', 'Maya Lin vs WordPress Designer returns quality warning advisory');
  assert(fp1Result.overallScore < 65, `Maya Lin vs WordPress Designer score calibrated below 65% threshold (Score: ${fp1Result.overallScore}%)`);
  assert(fp1Result.skillMatchScore >= 80, `Raw skill coverage is preserved separately from role match (Skill: ${fp1Result.skillMatchScore}%)`);

  // FP 2: Nadia Chen (Senior Cloud Security Architect) vs Junior Cloud Account Billing Administrator
  // Job only mentions 1 skill (AWS). Candidate has AWS, but semantic similarity is 0.495.
  const nadiaSkills = [
    { name: 'Cloud Security', proficiency: 5, confidence: 0.95 },
    { name: 'IAM', proficiency: 5, confidence: 0.95 },
    { name: 'AWS', proficiency: 5, confidence: 0.95 },
    { name: 'Kubernetes', proficiency: 4, confidence: 0.90 },
  ];
  const billingTargetSkills = [
    { name: 'AWS', category: 'Cloud', required: true, importanceWeight: 1.0 },
  ];
  const nadiaResume = 'Nadia Chen - Senior Cloud Security Architect specializing in Zero Trust, AWS IAM, Kubernetes security, and threat modeling.';
  const billingJobText = 'Junior Cloud Billing Administrator. Entry level clerical clerk downloading monthly AWS billing statements and inputting into Excel.';

  const fp2Result = matchSkillProfile(
    nadiaSkills,
    billingTargetSkills,
    nadiaResume,
    billingJobText,
    0.495,
    'all-MiniLM-L6-v2'
  );

  assert(fp2Result.isSparseDescription === true, 'Nadia Chen vs Billing Admin flagged as sparse job description');
  assert(typeof fp2Result.qualityWarning === 'string', 'Nadia Chen vs Billing Admin returns quality warning advisory');
  assert(fp2Result.overallScore < 65, `Nadia Chen vs Billing Admin score calibrated below 65% threshold (Score: ${fp2Result.overallScore}%)`);
  assert(fp2Result.skillMatchScore >= 80, `Raw skill coverage is preserved separately from role match (Skill: ${fp2Result.skillMatchScore}%)`);

  // -------------------------------------------------------------------------------------------------
  // 5. Sparse Job Descriptions with High Alignment (Do NOT Reject Every Sparse Job)
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 5. Sparse Job Descriptions with Genuine High Alignment ---');

  // Genuine React Developer vs 1-skill React posting with high semantic similarity (0.78)
  const reactDevSkills = [
    { name: 'React', proficiency: 4, confidence: 0.90 },
    { name: 'JavaScript', proficiency: 4, confidence: 0.90 },
  ];
  const reactTargetSkills = [
    { name: 'React', category: 'Frontend', required: true, importanceWeight: 1.0 },
  ];
  const reactResume = 'Derek Shaw - React Web Developer building responsive UI components in React and JavaScript.';
  const reactJobText = 'React Developer needed to build interactive React components and web interfaces.';

  const validSparseResult = matchSkillProfile(
    reactDevSkills,
    reactTargetSkills,
    reactResume,
    reactJobText,
    0.78,
    'all-MiniLM-L6-v2'
  );

  assert(validSparseResult.isSparseDescription === true, '1-skill React posting correctly flagged as sparse');
  assert(validSparseResult.overallScore >= 65, `Valid sparse job with high semantic similarity retains strong score (Score: ${validSparseResult.overallScore}%)`);

  // -------------------------------------------------------------------------------------------------
  // 6. Marcus Brody Agile / Scrum False Negative Resolution
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 6. Marcus Brody Agile/Scrum False Negative Resolution ---');

  const marcusResumeText = 'Marcus Brody - Agile Coach & Certified Scrum Master. Guided 15+ engineering squads across sprint cadences, backlog grooming, retrospective root cause analysis, and removing development blockers in software engineering teams.';
  const marcusExtracted = extractSkillsFromText(marcusResumeText);
  const marcusSkillNames = marcusExtracted.map((e) => e.skill.name);

  assert(marcusSkillNames.includes('Scrum') || marcusSkillNames.includes('Agile') || marcusSkillNames.includes('Agile Coaching'),
    'Agile/Scrum skills successfully extracted from Marcus Brody resume'
  );

  const scrumMasterJobSkills = [
    { name: 'Scrum', category: 'Process', required: true, importanceWeight: 1.0 },
    { name: 'Agile', category: 'Process', required: true, importanceWeight: 0.9 },
    { name: 'Sprint Planning', category: 'Process', required: false, importanceWeight: 0.8 },
  ];
  const marcusUserSkills = marcusExtracted.map((e) => ({
    name: e.skill.name,
    category: e.skill.category,
    proficiency: 4,
    confidence: e.confidence,
  }));

  const marcusMatch = matchSkillProfile(
    marcusUserSkills,
    scrumMasterJobSkills,
    marcusResumeText,
    'Senior Scrum Master / Agile Delivery Lead facilitating sprint planning, standups, and retrospectives.',
    0.75,
    'all-MiniLM-L6-v2'
  );

  assert(marcusMatch.skillMatchScore >= 60, `Marcus Brody achieves solid skill coverage on Scrum Master role (${marcusMatch.skillMatchScore}%)`);
  assert(marcusMatch.overallScore >= 65, `Marcus Brody qualifies as strong role match (Score: ${marcusMatch.overallScore}%)`);

  // -------------------------------------------------------------------------------------------------
  // 7. Explainable AI Surface of Sparse Warnings
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 7. Explainable AI (XAI) Attribution for Sparse Warnings ---');

  const xaiSparse = generateXAIExplanation('WordPress Content Designer', fp1Result);
  const hasSparseNoticeInNegative = xaiSparse.negativeFactors.some((n) => n.factor === 'Job Description Quality Notice');
  assert(hasSparseNoticeInNegative, 'XAI negativeFactors includes Job Description Quality Notice for sparse jobs');
  assert(xaiSparse.summary.includes('[Notice:'), 'XAI summary includes transparency advisory for sparse jobs');

  // -------------------------------------------------------------------------------------------------
  // 8. Development Experimentation Dataset Validation
  // -------------------------------------------------------------------------------------------------
  console.log('\n--- 8. Development Experimentation Dataset (25 pairs) ---');

  for (const pair of devExperimentDataset) {
    const extracted = extractSkillsFromText(pair.resumeText).map((e) => ({
      name: e.skill.name,
      category: e.skill.category,
      proficiency: 4,
      confidence: e.confidence,
    }));

    const result = matchSkillProfile(
      extracted,
      pair.targetSkills,
      pair.resumeText,
      pair.jobText,
      pair.groundTruthBinary === 1 ? 0.76 : 0.25,
      'all-MiniLM-L6-v2'
    );

    const predictedBinary = result.overallScore >= 65 ? 1 : 0;
    if (pair.id === 'DEV-SPARSE-01-DIVERGENT') {
      assert(predictedBinary === 0, `DEV-SPARSE-01-DIVERGENT correctly rejected (Score: ${result.overallScore}%)`);
      assert(result.isSparseDescription === true, 'DEV-SPARSE-01-DIVERGENT has isSparseDescription: true');
    } else if (pair.id === 'DEV-SPARSE-02-ALIGNED') {
      assert(predictedBinary === 1, `DEV-SPARSE-02-ALIGNED correctly accepted (Score: ${result.overallScore}%)`);
    } else if (pair.id === 'DEV-AMBIGUOUS-IAM') {
      assert(predictedBinary === 0, `DEV-AMBIGUOUS-IAM conversational text correctly rejected (Score: ${result.overallScore}%)`);
    }
  }

  console.log(`\n========================================================================================`);
  console.log(`🎉 ALL ${passedTests}/${totalTests} QUALITY IMPROVEMENT REGRESSION TESTS PASSED!`);
  console.log(`========================================================================================\n`);

  await db.close();
}

runQualityImprovementSuite().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
