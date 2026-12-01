import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

type EmbedResponse = {
  embedding: number[];
  embedding_dim?: number;
};

type EmbedErrorBody = {
  error?: { code?: string; message?: string };
};

export function faceEngineConfigured(): boolean {
  return Boolean(env.FACE_RECOGNITION_ENABLED && env.FACE_SERVICE_URL && env.FACE_SERVICE_API_KEY);
}

export async function embedImageFile(
  filePath: string,
  purpose: 'enroll' | 'attendance' = 'attendance',
): Promise<number[]> {
  if (!faceEngineConfigured()) {
    throw new AppError('Face recognition engine is not configured on the server', 503);
  }

  const buffer = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('file', new Blob([buffer]), path.basename(filePath));
  form.append('purpose', purpose);

  const base = env.FACE_SERVICE_URL!.replace(/\/$/, '');
  const res = await fetch(`${base}/embed`, {
    method: 'POST',
    headers: { 'X-API-Key': env.FACE_SERVICE_API_KEY! },
    body: form,
  });

  const json = (await res.json()) as EmbedResponse & EmbedErrorBody;
  if (!res.ok) {
    const msg = json.error?.message ?? `Face engine error (${res.status})`;
    throw new AppError(msg, res.status >= 400 && res.status < 500 ? res.status : 502);
  }
  if (!json.embedding?.length) {
    throw new AppError('Face engine returned no embedding', 502);
  }
  return json.embedding;
}

export function averageEmbeddings(vectors: number[][]): number[] {
  if (vectors.length === 0) {
    throw new AppError('No embeddings to combine', 500);
  }
  const dim = vectors[0].length;
  const sum = new Array(dim).fill(0) as number[];
  for (const v of vectors) {
    if (v.length !== dim) {
      throw new AppError('Embedding dimension mismatch', 500);
    }
    for (let i = 0; i < dim; i += 1) {
      sum[i] += v[i];
    }
  }
  const n = vectors.length;
  const avg = sum.map((x) => x / n);
  const norm = Math.sqrt(avg.reduce((acc, x) => acc + x * x, 0)) || 1;
  return avg.map((x) => x / norm);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom ? dot / denom : 0;
}

export type FaceTemplateFile = {
  embedding: number[];
  embedding_dim: number;
  createdAt: string;
  threshold: number;
};

export function templatePathForUser(userId: string | number): string {
  return path.join(env.UPLOAD_ROOT, 'hr', 'faces', `${userId}.emb.json`);
}

export function loadTemplate(userId: string | number): FaceTemplateFile | null {
  const candidates = [
    templatePathForUser(userId),
    path.join(env.UPLOAD_ROOT, 'faces', String(userId), 'template.json'),
  ];
  const found = candidates.find((file) => fs.existsSync(file));
  if (!found) return null;
  return JSON.parse(fs.readFileSync(found, 'utf8')) as FaceTemplateFile;
}

export function saveTemplate(userId: string | number, embedding: number[]): string {
  const dest = templatePathForUser(userId);
  const dir = path.dirname(dest);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const payload: FaceTemplateFile = {
    embedding,
    embedding_dim: embedding.length,
    createdAt: new Date().toISOString(),
    threshold: env.FACE_MATCH_THRESHOLD,
  };
  fs.writeFileSync(dest, JSON.stringify(payload), 'utf8');
  return `${userId}.emb.json`;
}