import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { runWhatIfSimulation } from '../ai/whatIfSimulator';
import { db } from '../db/database';

export async function analyzeWhatIf(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { simulatedSkillNames, targetCareerId, targetJobId } = req.body;

    if (!Array.isArray(simulatedSkillNames) || simulatedSkillNames.length === 0) {
      return res.status(400).json({ error: 'Please select at least one skill to simulate' });
    }

    const result = await runWhatIfSimulation({
      userId,
      simulatedSkillNames,
      targetCareerId,
      targetJobId,
    });

    return res.json(result);
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Simulation calculation failed' });
  }
}

export async function getSimulationHistory(req: AuthRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const simulations: any[] = await db.prepare(`
      SELECT s.*, c.name as target_career_name, j.title as target_job_title
      FROM what_if_simulations s
      LEFT JOIN careers c ON s.target_career_id = c.id
      LEFT JOIN jobs j ON s.target_job_id = j.id
      WHERE s.user_id = ?
      ORDER BY s.created_at DESC
      LIMIT 10
    `).all(userId);

    const formatted = await Promise.all(
      simulations.map(async (sim) => {
        const skills: any[] = await db.prepare(`
          SELECT sk.name, sk.category
          FROM what_if_skills ws
          JOIN skills sk ON ws.skill_id = sk.id
          WHERE ws.simulation_id = ?
        `).all(sim.id);

        return {
          ...sim,
          unlockedCareers: typeof sim.unlocked_careers === 'string' ? JSON.parse(sim.unlocked_careers || '[]') : (sim.unlocked_careers || []),
          skills,
        };
      })
    );

    return res.json({ simulations: formatted });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Failed to fetch simulations' });
  }
}
