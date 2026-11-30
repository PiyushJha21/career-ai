import { computeTfIdfSimilarity, cosineSimilarity as rawCosineSimilarity } from './vectorMatcher';
import { db } from '../db/database';
import crypto from 'crypto';

/**
 * Singleton pipeline promise holder for lazy model initialization.
 */
let pipelinePromise: Promise<any> | null = null;
let modelFailed = false;

// In-memory LRU-style cache for generated embeddings to avoid re-computing across calls
const embeddingMemoryCache = new Map<string, number[]>();
const MAX_CACHE_SIZE = 500;

/**
 * Lazily initializes and returns the Transformers.js feature-extraction pipeline.
 * Uses Xenova/all-MiniLM-L6-v2 with mean pooling and L2 normalization.
 */
export async function getEmbeddingPipeline(): Promise<any> {
  if (modelFailed) {
    return null;
  }

  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      try {
        // Dynamic import compatible with CommonJS and ES Modules
        const { pipeline, env } = await import('@xenova/transformers');
        
        // Configure local cache paths if desired, or allow default
        console.log('🤖 Initializing local all-MiniLM-L6-v2 Sentence Transformer pipeline...');
        const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
          quantized: true,
        });
        console.log('✅ all-MiniLM-L6-v2 Sentence Transformer ready (384-dimensional ONNX runtime on CPU).');
        return extractor;
      } catch (err: any) {
        console.warn('⚠️ Failed to initialize all-MiniLM-L6-v2 local pipeline. Falling back to TF-IDF vectorizer:', err.message);
        modelFailed = true;
        return null;
      }
    })();
  }

  return pipelinePromise;
}

/**
 * Validates and sanitizes text before embedding.
 * Truncates excessive text to preserve context window (all-MiniLM-L6-v2 max tokens: 256).
 */
export function sanitizeAndTruncateText(text: string, maxChars: number = 1500): string {
  if (!text || typeof text !== 'string') return '';
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  // Truncate at whole word boundary
  const truncated = cleaned.substring(0, maxChars);
  const lastSpace = truncated.lastIndexOf(' ');
  return (lastSpace > 0 ? truncated.substring(0, lastSpace) : truncated) + '...';
}

/**
 * Generates a 384-dimensional normalized dense embedding for a given text string.
 * Returns null if the model is unavailable or input is invalid.
 */
export async function generateDenseEmbedding(text: string): Promise<number[] | null> {
  const sanitized = sanitizeAndTruncateText(text);
  if (!sanitized || sanitized.length === 0) {
    return null;
  }

  // Check in-memory cache
  const cacheKey = crypto.createHash('sha256').update(sanitized).digest('hex');
  if (embeddingMemoryCache.has(cacheKey)) {
    return embeddingMemoryCache.get(cacheKey)!;
  }

  try {
    const extractor = await getEmbeddingPipeline();
    if (!extractor) {
      return null;
    }

    const output = await extractor(sanitized, {
      pooling: 'mean',
      normalize: true,
    });

    const vector: number[] = Array.from(output.data);

    // Save to in-memory cache
    if (embeddingMemoryCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = embeddingMemoryCache.keys().next().value;
      if (oldestKey) embeddingMemoryCache.delete(oldestKey);
    }
    embeddingMemoryCache.set(cacheKey, vector);

    return vector;
  } catch (err: any) {
    console.warn('⚠️ Dense embedding generation error, falling back:', err.message);
    return null;
  }
}

/**
 * Calculates semantic similarity between two texts.
 * Uses dense vector embeddings (all-MiniLM-L6-v2) + cosine similarity.
 * Automatically falls back to lexical TF-IDF cosine similarity if the neural model is unavailable.
 */
export async function computeSemanticOrTfIdfSimilarity(
  text1?: string,
  text2?: string
): Promise<{ similarity: number; method: 'all-MiniLM-L6-v2' | 'tf-idf-fallback' }> {
  if (!text1?.trim() || !text2?.trim()) {
    return { similarity: 0, method: 'tf-idf-fallback' };
  }

  try {
    const [vec1, vec2] = await Promise.all([
      generateDenseEmbedding(text1),
      generateDenseEmbedding(text2),
    ]);

    if (vec1 && vec2 && vec1.length === vec2.length && vec1.length > 0) {
      const sim = rawCosineSimilarity(vec1, vec2);
      const boundedSim = parseFloat(Math.min(1.0, Math.max(0.0, sim)).toFixed(3));
      return { similarity: boundedSim, method: 'all-MiniLM-L6-v2' };
    }
  } catch (err) {
    // Non-fatal, proceed to fallback
  }

  // Graceful fallback to existing TF-IDF calculation
  const tfidfSim = computeTfIdfSimilarity(text1, text2);
  return { similarity: tfidfSim, method: 'tf-idf-fallback' };
}

/**
 * Retrieves or computes and stores the 384-dim embedding for a stored job record in SQLite.
 */
export async function getOrComputeJobEmbedding(jobId: string, description: string): Promise<number[] | null> {
  if (!jobId || !description) return null;

  try {
    const textHash = crypto.createHash('sha256').update(description.trim()).digest('hex');

    // Check PostgreSQL cache and verify text has not changed
    const existing: any = await db.prepare('SELECT embedding, text_hash FROM job_embeddings WHERE job_id = ?').get(jobId);
    if (existing?.embedding && existing.text_hash === textHash) {
      try {
        return JSON.parse(existing.embedding);
      } catch {
        // Parse error, recompute
      }
    }

    const vector = await generateDenseEmbedding(description);
    if (vector) {
      await db.prepare(`
        INSERT INTO job_embeddings (job_id, embedding, model_name, text_hash)
        VALUES (?, ?, 'all-MiniLM-L6-v2', ?)
        ON CONFLICT(job_id) DO UPDATE SET
          embedding = excluded.embedding,
          text_hash = excluded.text_hash,
          created_at = CURRENT_TIMESTAMP
      `).run(jobId, JSON.stringify(vector), textHash);
    }

    return vector;
  } catch (err: any) {
    console.warn(`Job embedding caching failed for job ${jobId}:`, err.message);
    return null;
  }
}

/**
 * Retrieves or computes and stores the 384-dim embedding for a stored resume in SQLite.
 * Detects text modifications via text_hash checksum to invalidate stale embeddings.
 */
export async function getOrComputeResumeEmbedding(resumeId: string, extractedText: string): Promise<number[] | null> {
  if (!resumeId || !extractedText) return null;

  try {
    const textHash = crypto.createHash('sha256').update(extractedText.trim()).digest('hex');

    // Check PostgreSQL cache and verify text has not changed
    const existing: any = await db.prepare('SELECT embedding, text_hash FROM resume_embeddings WHERE resume_id = ?').get(resumeId);
    if (existing?.embedding && existing.text_hash === textHash) {
      try {
        return JSON.parse(existing.embedding);
      } catch {
        // Parse error, recompute
      }
    }

    const vector = await generateDenseEmbedding(extractedText);
    if (vector) {
      await db.prepare(`
        INSERT INTO resume_embeddings (resume_id, embedding, model_name, text_hash)
        VALUES (?, ?, 'all-MiniLM-L6-v2', ?)
        ON CONFLICT(resume_id) DO UPDATE SET
          embedding = excluded.embedding,
          text_hash = excluded.text_hash,
          created_at = CURRENT_TIMESTAMP
      `).run(resumeId, JSON.stringify(vector), textHash);
    }

    return vector;
  } catch (err: any) {
    console.warn(`Resume embedding caching failed for resume ${resumeId}:`, err.message);
    return null;
  }
}
