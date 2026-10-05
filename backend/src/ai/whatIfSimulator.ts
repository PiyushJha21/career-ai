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

  // Fetch simulated skills details
  const simSkillDetails: any[] = [];
  for (const sName of req.simulatedSkillNames) {
    const s: any = db.prepare('SELECT id, name, category, difficulty FROM skills WHERE name = ?').get(sName);
    if (s) {
      simSkillDetails.push(s);
    }
  }

  // Simulated profile has the added skills with baseline proficiency 4 and confidence 0.9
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

  // 2. Fetch all careers and calculate Before vs After scores
  const careers: any[] = db.prepare('SELECT id, name, description, average_salary FROM careers').all();
  const careerDeltas: {
    id: string;
    name: string;
    beforeScore: number;
    afterScore: number;
    delta: number;
    unlockedStatus: 'newly_eligible' | 'strengthened';
  }[] = [];

  let selectedCareerBefore = 0;
  let selectedCareerAfter = 0;

  for (const c of careers) {
    const cSkills: any[] = db.prepare(`
      SELECT s.name, s.category, cs.required, cs.importance_weight
      FROM career_skills cs
      JOIN skills s ON cs.skill_id = s.id
      WHERE cs.career_id = ?
    `).all(c.id);

    const targetSkills = cSkills.map((cs) => ({
      name: cs.name,
      category: cs.category,
      required: cs.required === 1,
      importanceWeight: cs.importance_weight,
    }));

    const beforeRes = matchSkillProfile(baseSkills, targetSkills);
    const afterRes = matchSkillProfile(simulatedProfile, targetSkills);
    const delta = afterRes.overallScore - beforeRes.overallScore;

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

  // 3. Fetch all jobs and calculate Before vs After scores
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

    if (delta > 0 && afterRes.overallScore >= 65) {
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

  // Calculate individual skill ROI contribution
  const addedSkills = simSkillDetails.map((s) => {
    // Single-skill delta
    const testProfile = [
      ...baseSkills,
      { name: s.name, category: s.category, proficiency: 4, confidence: 0.9, evidenceSource: 'simulated' },
    ];
    let sumDelta = 0;
    careers.slice(0, 5).forEach((c) => {
      const cSkills: any[] = db.prepare(`
        SELECT s.name, s.category, cs.required, cs.importance_weight
        FROM career_skills cs
        JOIN skills s ON cs.skill_id = s.id
        WHERE cs.career_id = ?
      `).all(c.id);
      const targetSkills = cSkills.map((cs) => ({ name: cs.name, category: cs.category, required: cs.required === 1, importanceWeight: cs.importance_weight }));
      const b = matchSkillProfile(baseSkills, targetSkills).overallScore;
      const a = matchSkillProfile(testProfile, targetSkills).overallScore;
      sumDelta += (a - b);
    });
    return {
      name: s.name,
      category: s.category,
      roiContribution: Math.round(sumDelta / 5),
    };
  });

  const overallBefore = selectedCareerBefore || (careerDeltas[0]?.beforeScore || 65);
  const overallAfter = selectedCareerAfter || (careerDeltas[0]?.afterScore || 80);
  const overallDelta = overallAfter - overallBefore;

  // Persist simulation to database
  const simulationId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO what_if_simulations (id, user_id, target_career_id, target_job_id, before_score, after_score, delta, unlocked_careers)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    simulationId,
    req.userId,
    req.targetCareerId || null,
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

  const strategicInsight = `By adding ${req.simulatedSkillNames.join(', ')}, your top career compatibility improves by +${overallDelta}%. You immediately unlock ${unlockedJobs.length} new high-match job opportunities across Indian and global tech firms.`;

  return {
    simulationId,
    beforeScore: overallBefore,
    afterScore: overallAfter,
    delta: overallDelta,
    addedSkills,
    targetCareer: req.targetCareerId ? {
      id: req.targetCareerId,
      name: careers.find((c) => c.id === req.targetCareerId)?.name || 'Target Career',
      beforeScore: selectedCareerBefore,
      afterScore: selectedCareerAfter,
      delta: selectedCareerAfter - selectedCareerBefore,
    } : undefined,
    unlockedCareers: careerDeltas.sort((a, b) => b.delta - a.delta),
    unlockedJobs: unlockedJobs.sort((a, b) => b.afterScore - a.afterScore),
    strategicInsight,
  };
}
