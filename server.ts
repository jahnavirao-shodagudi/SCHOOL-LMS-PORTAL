import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for iframe preview
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Helper: safely escape CSV cells against formula injection
function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (/[",]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

// Validation schemas synced with firebase-blueprint.json
const studentSchema = z.object({
  admissionNo: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180).optional().or(z.literal('')),
  classId: z.string().trim().min(1).max(128),
  className: z.string().trim().min(1).max(40),
  sectionName: z.string().trim().min(1).max(16),
  rollNo: z.number().int().min(1).max(999),
  board: z.enum(['CBSE', 'ICSE', 'STATE']),
  parentName: z.string().trim().min(2).max(120),
  parentPhone: z.string().trim().max(24).optional().or(z.literal('')),
  parentEmail: z.string().trim().email().max(180).optional().or(z.literal('')),
  feeStatus: z.enum(['PAID', 'PENDING', 'PARTIAL']),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

const assignmentSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(1500).optional().default(''),
  subjectName: z.string().trim().min(2).max(100),
  className: z.string().trim().min(1).max(60),
  dueDate: z.string().trim().min(4).max(32),
  maxMarks: z.number().min(1).max(500),
  status: z.enum(['PUBLISHED', 'DRAFT', 'CLOSED']),
});

const uploadCheckSchema = z.object({
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  scope: z.enum(['MATERIAL', 'SUBMISSION']),
});

const feePaymentSchema = z.object({
  studentName: z.string().trim().min(2).max(120),
  className: z.string().trim().min(1).max(60),
  feeTitle: z.string().trim().min(2).max(120),
  amountPaid: z.number().min(0).max(2000000),
  totalDue: z.number().min(0).max(2000000),
  method: z.enum(['UPI', 'NEFT', 'CARD', 'CASH']),
  status: z.enum(['PAID', 'PENDING', 'PARTIAL']),
});

const csvExportSchema = z.object({
  reportName: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_\-\s]+$/),
  columns: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
  rows: z.array(z.array(z.union([z.string(), z.number(), z.boolean(), z.null()]))).max(500),
});

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/plain',
]);

function checkFirebaseConfigPresent(): boolean {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  return fs.existsSync(cfgPath);
}

// REST API routes
const api = express.Router();

api.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'eduvanta-api',
    timestamp: new Date().toISOString(),
    firebaseConfigured: checkFirebaseConfigPresent(),
  });
});

api.get('/meta', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    data: {
      brand: 'EDUVANTA',
      tagline: 'Empowering Education. Connecting Futures.',
      currency: 'INR',
      locale: 'en-IN',
      academicYear: '2026-27',
      boards: ['CBSE', 'ICSE', 'STATE'],
      roles: ['ADMIN', 'TEACHER', 'STUDENT', 'PARENT'],
      endpoints: [
        '/api/health',
        '/api/meta',
        '/api/validate/student',
        '/api/validate/assignment',
        '/api/validate/fee',
        '/api/validate/upload',
        '/api/reports/export-csv',
      ],
    },
  });
});

api.post('/validate/student', (req: Request, res: Response) => {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Validation failed', issues: parsed.error.flatten().fieldErrors });
    return;
  }
  res.json({ ok: true, data: parsed.data });
});

api.post('/validate/assignment', (req: Request, res: Response) => {
  const parsed = assignmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Validation failed', issues: parsed.error.flatten().fieldErrors });
    return;
  }
  res.json({ ok: true, data: parsed.data });
});

api.post('/validate/fee', (req: Request, res: Response) => {
  const parsed = feePaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Validation failed', issues: parsed.error.flatten().fieldErrors });
    return;
  }
  res.json({ ok: true, data: parsed.data });
});

api.post('/validate/upload', (req: Request, res: Response) => {
  const parsed = uploadCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid upload metadata. Maximum file size is 10 MB.' });
    return;
  }
  if (!ALLOWED_MIME_TYPES.has(parsed.data.mimeType)) {
    res.status(400).json({ ok: false, error: 'Unsupported file type. Allowed: PDF, Office docs, PNG, JPEG, WebP, or TXT.' });
    return;
  }
  const safeBase = path.basename(parsed.data.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!safeBase || safeBase.startsWith('.')) {
    res.status(400).json({ ok: false, error: 'Invalid file name.' });
    return;
  }
  res.json({ ok: true, data: { safeFileName: safeBase, accepted: true, maxSizeBytes: 10 * 1024 * 1024 } });
});

api.post('/reports/export-csv', (req: Request, res: Response) => {
  const parsed = csvExportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid CSV export payload' });
    return;
  }
  const { reportName, columns, rows } = parsed.data;
  const headerLine = columns.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  const csvContent = [headerLine, ...bodyLines].join('\r\n');
  const fileSlug = reportName.toLowerCase().replace(/\s+/g, '-');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="eduvanta-${fileSlug}.csv"`);
  res.send(csvContent);
});

app.use('/api', api);

// Structured API error handler
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found' });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EDUVANTA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EDUVANTA server:', err);
  process.exit(1);
});
