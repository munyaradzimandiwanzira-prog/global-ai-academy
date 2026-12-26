/**
 * Skills Exchange. Public: browse, view every file, download the verified zip, report.
 * Signed-in verified users: upload and see their submissions. Admins: queue, approve, decline, unlist, remove, alerts.
 */
import { z } from 'zod';
import { body, createRouter, requirePermission, requireUser } from '../app';
import { audit } from '../lib/db';
import { badRequest, notFound } from '../lib/errors';
import { hit } from '../lib/ratelimit';
import { approveVersion, buildZip, declineVersion, getSkill, listSkills, mySubmissions, raiseAlert, scanText, setSkillStatus, submitSkill } from '../lib/skills';
import { SKILL_CATEGORIES, SKILL_NAME, submitSchema } from '@shared/skills';

const skills = createRouter();

skills.get('/', async (c) => {
  const q = z.object({ category: z.enum(SKILL_CATEGORIES).optional(), search: z.string().max(60).optional(), sort: z.enum(['popular', 'new']).optional() }).safeParse(c.req.query());
  if (!q.success) throw badRequest('Unknown filter.');
  return c.json({ items: await listSkills(c.env.DB, q.data) });
});

skills.get('/mine', async (c) => {
  const user = requireUser(c);
  return c.json({ items: await mySubmissions(c.env.DB, user.id) });
});

skills.post('/submit', async (c) => {
  const user = requireUser(c);
  const input = await body(c, submitSchema);
  const result = await submitSkill(c.env, user, input);
  await audit(c.env.DB, user.id, 'skills.submit', result.slug, { version: result.version, status: result.status });
  return c.json(result);
});

skills.get('/:slug', async (c) => {
  const slug = c.req.param('slug');
  if (!SKILL_NAME.test(slug)) throw notFound('No such skill.');
  const s = await getSkill(c.env.DB, slug);
  if (!s) throw notFound('No such skill.');
  return c.json({ skill: s });
});

skills.get('/:slug/download', async (c) => {
  const slug = c.req.param('slug');
  if (!SKILL_NAME.test(slug)) throw notFound('No such skill.');
  const z = await buildZip(c.env.DB, slug);
  if (!z) throw notFound('No such skill.');
  return new Response(z.bytes, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="${z.name}"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
});

skills.post('/:slug/report', async (c) => {
  const user = requireUser(c);
  const slug = c.req.param('slug');
  const { reason } = await body(c, z.object({ reason: z.string().trim().min(10).max(1000) }));
  await hit(c.env.DB, `skills-report:${user.id}`, 10, 86_400, 'You have sent a lot of reports today. Try again tomorrow.');
  const s = await c.env.DB.prepare('SELECT id FROM skills WHERE slug = ? AND status = ?').bind(slug, 'live').first<{ id: number }>();
  if (!s) throw notFound('No such skill.');
  const r = await c.env.DB.prepare('INSERT INTO skill_reports (skill_id, user_id, reason) VALUES (?, ?, ?) ON CONFLICT(skill_id, user_id) DO NOTHING').bind(s.id, user.id, reason).run();
  if (r.meta.changes) {
    const flags = scanText(reason);
    await raiseAlert(c.env, { kind: 'report', userId: user.id, skillId: s.id, who: `${user.name} <${user.email}>`, lines: [`Report on ${slug}:`, reason, ...(flags.length ? ['', `The report itself tripped: ${flags.join(', ')}`] : [])] });
  }
  return c.json({ ok: true });
});

// ── Admin ─────────────────────────────────────────────────────────────────────────
const PERM = 'announcement.global' as const;

skills.get('/admin/queue', async (c) => {
  requirePermission(c, PERM);
  const db = c.env.DB;
  const [versions, alerts, catalogue] = await Promise.all([
    db.prepare(`SELECT v.id, s.slug, s.status AS skill_status, v.version, v.status, v.reason, v.description, v.files, v.notes, v.findings, v.review, v.created_at, u.name, u.email
      FROM skill_versions v JOIN skills s ON s.id = v.skill_id LEFT JOIN users u ON u.id = v.owner_id ORDER BY (v.status IN ('pending_admin', 'error')) DESC, v.created_at DESC LIMIT 60`).all(),
    db.prepare(`SELECT a.id, a.kind, a.detail, a.emailed, a.created_at, u.email FROM skill_alerts a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC LIMIT 60`).all(),
    db.prepare(`SELECT s.slug, s.status, s.downloads, (SELECT COUNT(*) FROM skill_reports r WHERE r.skill_id = s.id) AS reports FROM skills s WHERE s.live_version_id IS NOT NULL ORDER BY s.updated_at DESC LIMIT 100`).all(),
  ]);
  return c.json({
    versions: versions.results.map((v) => ({ ...v, files: JSON.parse(v.files as string), findings: JSON.parse(v.findings as string), review: v.review ? JSON.parse(v.review as string) : null })),
    alerts: alerts.results,
    skills: catalogue.results,
  });
});

skills.post('/admin/versions/:id/:action', async (c) => {
  const actor = requirePermission(c, PERM);
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id)) throw notFound('No such version.');
  const action = c.req.param('action');
  if (action === 'approve') {
    if (!(await approveVersion(c.env.DB, id, actor.id))) throw notFound('No such version.');
  } else if (action === 'decline') {
    const { reason } = await body(c, z.object({ reason: z.string().max(500).default('') }));
    if (!(await declineVersion(c.env.DB, id, actor.id, reason))) throw badRequest('Only a waiting version can be declined.');
  } else throw notFound('Unknown action.');
  await audit(c.env.DB, actor.id, `skills.${action}`, String(id));
  return c.json({ ok: true });
});

skills.post('/admin/skills/:slug/status', async (c) => {
  const actor = requirePermission(c, PERM);
  const { status } = await body(c, z.object({ status: z.enum(['live', 'unlisted', 'removed']) }));
  if (!(await setSkillStatus(c.env.DB, c.req.param('slug'), status))) throw notFound('No such skill.');
  await audit(c.env.DB, actor.id, 'skills.status', c.req.param('slug'), { status });
  return c.json({ ok: true });
});

export default skills;
