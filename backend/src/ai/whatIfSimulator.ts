import { db } from '../db/database';
import { matchSkillProfile } from './vectorMatcher';
import crypto from 'crypto';

export interface WhatIfSimulationRequest {
  userId: string;
  simulatedSkillNames: string[];
  targetCareerId?: string;
  targetJobId?: string;
}

export interface WhatIfSimulationResult {
  simulationId: string;
  beforeScore: number;
  afterScore: number;
  delta: number;
  addedSkills: { name: string; category: string; roiContribution: number }[];
  targetCareer?: {
    id: string;
    name: string;
    beforeScore: number;
    afterScore: number;
    delta: number;
  };
  unlockedCareers: {
    id: string;
    name: string;
    beforeScore: number;
    afterScore: number;
    delta: number;
    unlockedStatus: 'newly_eligible' | 'strengthened';
  }[];
  unlockedJobs: {
    id: string;
    title: string;
    company: string;
    location: string;
    beforeScore: number;
    afterScore: number;
    delta: number;
    salaryRange: string;
  }[];
  strategicInsight: string;
}

/**
 * Runs What-If simulation recalculating real vector compatibility scores
 */
export function runWhatIfSimulation(req: WhatIfSimulationRequest): WhatIfSimulationResult {
  // 1. Fetch user's existing skills
  const userSkills: any[] = db.prepare(`
    SELECT s.id, s.name, s.category, us.proficiency, us.confidence
    FROM user_skills us
    JOIN skills s ON us.skill_id = s.id
    WHERE us.user_id = ?
  `).all(req.userId);

  const baseSkills = userSkills.map((us) => ({
    name: us.name,
    category: us.category,
    proficiency: us.proficiency,
    confidence: us.confidence,
    evidenceSource: 'existing',
  }));

  const existingSkillNameSet = new Set(baseSkills.map((s) => s.name.toLowerCase().trim()));

  // Categorize requested simulated skills: truly new vs already acquired
  const requestedSkillNames = Array.from(new Set(req.simulatedSkillNames || []));
  const trulyNewSkillNames: string[] = [];
  const alreadyAcquiredSkillNames: string[] = [];

  for (const sName of requestedSkillNames) {
    if (existingSkillNameSet.has(sName.toLowerCase().trim())) {
      alreadyAcquiredSkillNames.push(sName);
    } else {
      trulyNewSkillNames.push(sName);
    }
  }

  // Fetch simulated skills details for new skills
  const simSkillDetails: any[] = [];
  for (const sName of trulyNewSkillNames) {
    const s: any = db.prepare('SELECT id, name, category, difficulty FROM skills WHERE LOWER(name) = LOWER(?)').get(sName.trim());
    if (s) {
      simSkillDetails.push(s);
    }
  }

  // Simulated profile adds truly new skills (proficiency 4, confidence 0.9)
  // Already acquired skills are NOT duplicated and do not increase score again
  const simulatedProfile = [
    ...baseSkills,
    ...simSkillDetails.map((s) => ({
      name: s.name,
      category: s.category,
      proficiency: 4,
      confidence: 0.9,
      evidenceSource: 'simulated',
    })),
  ];

  // 2. Fetch all careers and determine Target Career
  const careers: any[] = db.prepare('SELECT id, name, description, average_salary FROM careers').all();
  const careerDeltas: {
    id: string;
    name: string;
    beforeScore: number;
    afterScore: number;
    delta: number;
    unlockedStatus: 'newly_eligible' | 'strengthened';
  }[] = [];

  // Helper to load target skills for a career
  const getCareerTargetSkills = (careerId: string) => {
    const cSkills: any[] = db.prepare(`
      SELECT s.name, s.category, cs.required, cs.importance_weight
      FROM career_skills cs
      JOIN skills s ON cs.skill_id = s.id
      WHERE cs.career_id = ?
    `).all(careerId);

    return cSkills.map((cs) => ({
      name: cs.name,
      category: cs.category,
      required: cs.required === 1,
      importanceWeight: cs.importance_weight,
    }));
  };

  let selectedCareerBefore = 0;
  let selectedCareerAfter = 0;

  for (const c of careers) {
    const targetSkills = getCareerTargetSkills(c.id);
    const beforeRes = matchSkillProfile(baseSkills, targetSkills);
    const afterRes = matchSkillProfile(simulatedProfile, targetSkills);
    const delta = Math.max(0, afterRes.overallScore - beforeRes.overallScore);

    if (req.targetCareerId === c.id) {
      selectedCareerBefore = beforeRes.overallScore;
      selectedCareerAfter = afterRes.overallScore;
    }

    if (delta > 0 || afterRes.overallScore >= 70) {
      careerDeltas.push({
        id: c.id,
        name: c.name,
        beforeScore: beforeRes.overallScore,
        afterScore: afterRes.overallScore,
        delta,
        unlockedStatus: beforeRes.overallScore < 70 && afterRes.overallScore >= 70 ? 'newly_eligible' : 'strengthened',
      });
    }
  }

  // Identify the target career object
  let targetCareerObj = careers.find((c) => c.id === req.targetCareerId);
  if (!targetCareerObj && careers.length > 0) {
    // Fall back to top career by base match
    const rankedBase = [...careers].map((c) => {
      const ts = getCareerTargetSkills(c.id);
      return { career: c, score: matchSkillProfile(baseSkills, ts).overallScore };
    }).sort((a, b) => b.score - a.score);
    targetCareerObj = rankedBase[0]?.career || careers[0];
  }

  const targetCareerId = targetCareerObj ? targetCareerObj.id : req.targetCareerId;
  const targetCareerName = targetCareerObj ? targetCareerObj.name : 'Target Career';
  const targetCareerSkills = targetCareerId ? getCareerTargetSkills(targetCareerId) : [];

  const overallBefore = selectedCareerBefore || (targetCareerSkills.length > 0 ? matchSkillProfile(baseSkills, targetCareerSkills).overallScore : 65);
  const overallAfter = selectedCareerAfter || (targetCareerSkills.length > 0 ? matchSkillProfile(simulatedProfile, targetCareerSkills).overallScore : 80);
  const overallDelta = Math.max(0, overallAfter - overallBefore);

  // 3. Calculate individual skill ROI contribution using the EXACT SAME target career pipeline
  const addedSkills: { name: string; category: string; roiContribution: number }[] = [];

  // Truly new skills evaluated against the target career
  for (const s of simSkillDetails) {
    const singleSkillProfile = [
      ...baseSkills,
      { name: s.name, category: s.category, proficiency: 4, confidence: 0.9, evidenceSource: 'simulated' },
    ];
    const singleRes = matchSkillProfile(singleSkillProfile, targetCareerSkills);
    const singleDelta = Math.max(0, singleRes.overallScore - overallBefore);

    addedSkills.push({
      name: s.name,
      category: s.category,
      roiContribution: singleDelta,
    });
  }

  // Already acquired skills contribute +0% (cannot double-count)
  for (const sName of alreadyAcquiredSkillNames) {
    const existing = baseSkills.find((bs) => bs.name.toLowerCase().trim() === sName.toLowerCase().trim());
    addedSkills.push({
      name: existing?.name || sName,
      category: existing?.category || 'Existing',
      roiContribution: 0,
    });
  }

  // 4. Fetch all jobs and calculate Before vs After scores
  // A job is "newly unlocked" if candidate was ineligible (< 65) before and becomes eligible (>= 65) after
  const jobs: any[] = db.prepare('SELECT id, title, company, location, salary_range FROM jobs').all();
  const unlockedJobs: {
    id: string;
    title: string;
    company: string;
    location: string;
    beforeScore: number;
    afterScore: number;
    delta: number;
    salaryRange: string;
  }[] = [];

  for (const j of jobs) {
    const jSkills: any[] = db.prepare(`
      SELECT s.name, s.category, js.required, js.importance_weight
      FROM job_skills js
      JOIN skills s ON js.skill_id = s.id
      WHERE js.job_id = ?
    `).all(j.id);

    const targetSkills = jSkills.map((js) => ({
      name: js.name,
      category: js.category,
      required: js.required === 1,
      importanceWeight: js.importance_weight,
    }));

    const beforeRes = matchSkillProfile(baseSkills, targetSkills);
    const afterRes = matchSkillProfile(simulatedProfile, targetSkills);
    const delta = afterRes.overallScore - beforeRes.overallScore;

    // Newly unlocked: crossed the 65% interview readiness threshold
    if (beforeRes.overallScore < 65 && afterRes.overallScore >= 65) {
      unlockedJobs.push({
        id: j.id,
        title: j.title,
        company: j.company,
        location: j.location,
        beforeScore: beforeRes.overallScore,
        afterScore: afterRes.overallScore,
        delta,
        salaryRange: j.salary_range || 'Competitive',
      });
    }
  }

  // 5. Build dynamic, accurate strategic insight
  let strategicInsight = '';
  if (overallDelta > 0) {
    strategicInsight = `By adding ${trulyNewSkillNames.join(', ')}, your ${targetCareerName} compatibility improves from ${overallBefore}% to ${overallAfter}% (+${overallDelta}%). This closes key competency requirements and unlocks ${unlockedJobs.length} new hiring opportunities across tech firms.`;
  } else if (alreadyAcquiredSkillNames.length > 0 && trulyNewSkillNames.length === 0) {
    strategicInsight = `The selected skill(s) (${alreadyAcquiredSkillNames.join(', ')}) are already verified in your profile. Re-adding an acquired skill does not alter your baseline compatibility of ${overallBefore}% for ${targetCareerName}.`;
  } else {
    strategicInsight = `Adding ${requestedSkillNames.join(', ')} does not directly impact the required competencies for ${targetCareerName}. Baseline compatibility remains steady at ${overallBefore}%. Focus on required gaps for this track to boost compatibility.`;
  }

  // 6. Persist simulation to database
  const simulationId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO what_if_simulations (id, user_id, target_career_id, target_job_id, before_score, after_score, delta, unlocked_careers)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    simulationId,
    req.userId,
    targetCareerId || null,
    req.targetJobId || null,
    overallBefore,
    overallAfter,
    overallDelta,
    JSON.stringify(careerDeltas.map((c) => c.name))
  );

  for (const s of simSkillDetails) {
    db.prepare('INSERT OR IGNORE INTO what_if_skills (id, simulation_id, skill_id) VALUES (?, ?, ?)').run(
      crypto.randomUUID(),
      simulationId,
      s.id
    );
  }

  return {
    simulationId,
    beforeScore: overallBefore,
    afterScore: overallAfter,
    delta: overallDelta,
    addedSkills,
    targetCareer: targetCareerId ? {
      id: targetCareerId,
      name: targetCareerName,
      beforeScore: overallBefore,
      afterScore: overallAfter,
      delta: overallDelta,
    } : undefined,
    unlockedCareers: careerDeltas.sort((a, b) => b.delta - a.delta),
    unlockedJobs: unlockedJobs.sort((a, b) => b.afterScore - a.afterScore),
    strategicInsight,
  };
}
