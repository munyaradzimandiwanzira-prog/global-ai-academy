/**
 * Security Watch API. Public: published briefings and the live course. Admin (announcement.global,
 * audited): switches with the master stop, run now, approve / unpublish, and the run log.
 */
import { z } from 'zod';
import { body, createRouter, requirePermission } from '../app';
import { audit } from '../lib/db';
import { badRequest, notFound } from '../lib/errors';
import { getBrief, getFlags, listBriefs, liveLessons, publishBrief, runLog, runSecWatch, setFlags, unpublishBrief } from '../lib/secwatch';
import { flagsSchema, mergeFlags } from '@shared/secwatch';

const sec = createRouter();
const DAY = /^\d{4}-\d{2}-\d{2}$/;

sec.get('/briefs', async (c) => c.json({ items: await listBriefs(c.env.DB, 30) }));
sec.get('/course', async (c) => c.json({ lessons: await liveLessons(c.env.DB) }));
sec.get('/briefs/:day', async (c) => {
  const day = c.req.param('day');
  if (!DAY.test(day)) throw notFound('No briefing for that day.');
  const b = await getBrief(c.env.DB, day);
  if (!b) throw notFound('No briefing for that day.');
  const { problems: _p, ...pub } = b;
  return c.json({ brief: pub });
});

// ── Admin ─────────────────────────────────────────────────────────────────────────
sec.get('/admin/status', async (c) => {
  requirePermission(c, 'announcement.global');
  const [flags, briefs, runs] = await Promise.all([getFlags(c.env.DB), listBriefs(c.env.DB, 14, true), runLog(c.env.DB, 80)]);
  return c.json({ flags, briefs, runs });
});

sec.put('/admin/flags', async (c) => {
  const actor = requirePermission(c, 'announcement.global');
  const patch = await body(c, flagsSchema);
  const before = await getFlags(c.env.DB);
  const next = mergeFlags({ ...before, ...patch });
  await setFlags(c.env.DB, next, actor.id);
  await audit(c.env.DB, actor.id, 'secwatch.flags', undefined, { before, after: next });
  return c.json({ flags: next });
});

sec.post('/admin/run', async (c) => {
  const actor = requirePermission(c, 'announcement.global');
  const { day } = await body(c, z.object({ day: z.string().regex(DAY).optional() }));
  const result = await runSecWatch(c.env, { day, force: true });
  await audit(c.env.DB, actor.id, 'secwatch.run', day, result);
  return c.json(result);
});

sec.get('/admin/briefs/:day', async (c) => {
  requirePermission(c, 'announcement.global');
  const b = await getBrief(c.env.DB, c.req.param('day'), true);
  if (!b) throw notFound('No briefing for that day.');
  return c.json({ brief: b });
});

sec.post('/admin/briefs/:day/:action', async (c) => {
  const actor = requirePermission(c, 'announcement.global');
  const { day, action } = c.req.param();
  if (!DAY.test(day)) throw notFound('No briefing for that day.');
  if (action === 'publish') {
    if (!(await getFlags(c.env.DB)).enabled) throw badRequest('Security Watch is stopped. Turn it on before publishing.');
    const b = await getBrief(c.env.DB, day, true);
    if (b?.problems.length) throw badRequest('This briefing failed its checks and cannot be published. Run it again.');
    if (!(await publishBrief(c.env.DB, day))) throw badRequest('Only a held or unpublished briefing can be published.');
  } else if (action === 'unpublish') {
    if (!(await unpublishBrief(c.env.DB, day))) throw badRequest('Only a published briefing can be unpublished.');
  } else throw notFound('Unknown action.');
  await audit(c.env.DB, actor.id, `secwatch.${action}`, day);
  return c.json({ ok: true });
});

export default sec;
