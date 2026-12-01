import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase, pool } from './db/database';
import {
  ensureJobsCatalogSeeded,
  ensureCareersCatalogSeeded,
  ensureSkillRelationshipsSeeded,
  ensureLearningResourcesSeeded,
} from './db/seedCatalog';
import { createCorsOptions } from './middleware/corsConfig';
import { loadOntologyAsync } from './ai/normalizer';
import authRoutes from './routes/authRoutes';
import resumeRoutes from './routes/resumeRoutes';
import jobRoutes from './routes/jobRoutes';
import skillsRoutes from './routes/skillsRoutes';
import careerRoutes from './routes/careerRoutes';
import roadmapRoutes from './routes/roadmapRoutes';
import simulatorRoutes from './routes/simulatorRoutes';
import githubRoutes from './routes/githubRoutes';

dotenv.config();

// Database and ontology initialization is awaited before the server starts.

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors(createCorsOptions(process.env.CORS_ORIGIN, process.env.NODE_ENV)));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check (both paths for compatibility)
const healthHandler = (req: Request, res: Response) => {
  res.json({
    status: 'online',
    system: 'AI Career Intelligence Platform',
    version: '1.0.0',
    aiModel: 'sentence-transformers/all-MiniLM-L6-v2 (local-onnx)',
    embeddingDimensions: 384,
    timestamp: new Date().toISOString(),
  });
};
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Database health check
app.get('/api/health/db', async (req: Request, res: Response) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT current_database(), version()');
    client.release();
    res.json({
      status: 'connected',
      database: result.rows[0].current_database,
      version: result.rows[0].version?.split(' ')[1],
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(503).json({
      status: 'disconnected',
      error: err.message,
      hint: 'Ensure the PostgreSQL container (career-ai-postgres) is running: docker start career-ai-postgres',
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/careers', careerRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/simulator', simulatorRoutes);
app.use('/api/github', githubRoutes);

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

const HOST = process.env.HOST || '0.0.0.0';

async function startServer() {
  try {
    await initDatabase();
    await loadOntologyAsync();
    console.log('🧠 Skill ontology loaded from PostgreSQL database');
    await ensureJobsCatalogSeeded();
    await ensureCareersCatalogSeeded();
    await ensureSkillRelationshipsSeeded();
    await ensureLearningResourcesSeeded();

    app.listen(Number(PORT), HOST, () => {
      console.log(`🚀 AI Career Intelligence Backend running at http://${HOST}:${PORT}`);
      console.log(`📊 Health check available at http://${HOST}:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('Failed to initialize PostgreSQL database or ontology:', err);
    process.exit(1);
  }
}

startServer();

export default app;
