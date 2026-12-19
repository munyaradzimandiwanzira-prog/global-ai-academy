import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);
const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(128, 'Use at most 128 characters')
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use at least one letter and one number');

/** Cloudflare Turnstile response token (only checked when Turnstile is configured). */
const turnstileToken = z.string().max(2048).optional();

export const levelSchema = z.enum(['kids', 'beginner', 'intermediate', 'advanced']);

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email,
  password,
  level: levelSchema.default('beginner'),
  city: z.string().trim().max(60).optional(),
  // Teachers request elevated access; an admin approves it.
  wantsToTeach: z.boolean().optional(),
  // A teacher's invite code (from a shared link), and/or listed teachers the student picked.
  inviteCode: z.string().trim().regex(/^[A-Za-z0-9-]{4,32}$/, 'That invite code doesn’t look right').optional().or(z.literal('')),
  teacherIds: z.array(z.string().max(40)).max(3).optional(),
  // Consent record (Cyber and Data Protection Act): terms + privacy, and a guardian's agreement for under-18s.
  acceptTerms: z.literal(true, { error: 'Please agree to the terms and privacy policy to continue' }),
  turnstileToken,
  /** The page that asked them to sign up (the sign-up wall), for counting which pages bring sign-ups. */
  from: z.string().max(300).optional(),
});

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password').max(128), turnstileToken });
export const forgotSchema = z.object({ email, turnstileToken });
export const mfaVerifySchema = z.object({ challenge: z.string().min(20).max(100), code: z.string().trim().min(6).max(12) });
export const mfaResendSchema = z.object({ challenge: z.string().min(20).max(100) });
export const mfaCodeSchema = z.object({ code: z.string().trim().min(6).max(12) });
export const mfaSetupSchema = z.object({ password: z.string().min(1, 'Enter your password').max(128) });
export const mfaDisableSchema = z.object({ password: z.string().min(1, 'Enter your password').max(128), code: z.string().trim().min(6).max(12) });
export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password').max(128),
  code: z.string().trim().max(12).optional(),
  confirm: z.literal('DELETE', { error: 'Type DELETE to confirm' }),
});
/** Email links carry a long token; a cut-off link gets a plain explanation instead of a validator message. */
const linkToken = z.string().min(20, 'This link is incomplete. Open it again from your email, or ask for a new one.').max(200, 'This link is not valid.');
export const resetSchema = z.object({ token: linkToken, password });
export const verifySchema = z.object({ token: linkToken });

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().max(60).nullable().optional(),
  school: z.string().trim().max(120).nullable().optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  level: levelSchema,
});

export const changePasswordSchema = z.object({ current: z.string().min(1).max(128), next: password });

export const progressSchema = z.object({
  trackId: z.string().min(1).max(60),
  lessonSlug: z.string().min(1).max(80),
  status: z.enum(['started', 'completed']),
});

/** Kids Zone level keys the games report, e.g. "maze:3", "math:×:2", "turtle:square". */
export const KIDS_ACTIVITY_KEY = /^(maze|bug|turtle|pixel|binary|circuit|math|safari|sorting|pcbuilder|terminal|functions|launch|bridge|packets|linebot|gamemaker|teachai):[^\s:]{1,24}(:[^\s:]{1,8})?$/u;

export const activitySchema = z.object({
  kind: z.enum(['exercise', 'challenge', 'quiz', 'kids']),
  refId: z.string().min(1).max(160),
  trackId: z.string().max(60).optional(),
  passed: z.boolean(),
  score: z.number().min(0).max(100).optional(),
  code: z.string().max(20000).optional(),
});

export const goalSchema = z.object({
  title: z.string().trim().min(3).max(120),
  kind: z.enum(['lessons_per_week', 'finish_track', 'minutes_per_day']),
  target: z.number().int().min(1).max(500),
  trackId: z.string().max(60).nullable().optional(),
  deadline: z.string().date().nullable().optional(),
});

export const hintSchema = z.object({
  task: z.string().max(4000),
  code: z.string().max(12000),
  language: z.string().max(20),
  error: z.string().max(4000).optional(),
  attempt: z.number().int().min(1).max(10).default(1),
  lessonTitle: z.string().max(200).optional(),
});

export const tutorSchema = z.object({
  trackId: z.string().max(60).optional(),
  lessonTitle: z.string().max(200).optional(),
  lessonExcerpt: z.string().max(6000).optional(),
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(24)
    .refine((ms) => ms.reduce((n, m) => n + m.content.length, 0) <= 24_000, 'This chat is too long. Start a new one to keep going.'),
});

/** Zuva agent chat. Guests send their short history; signed-in learners send a threadId instead. */
export const zuvaChatSchema = z.object({
  mode: z.enum(['kids', 'learner', 'teacher', 'esl', 'maths', 'lang']),
  message: z.string().trim().min(1, 'Type or say something first').max(2000),
  threadId: z.string().max(40).optional(),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) })).max(8).optional(),
  page: z.object({ path: z.string().max(200), title: z.string().max(200).optional() }).optional(),
  lesson: z.object({ trackId: z.string().max(60).optional(), lessonTitle: z.string().max(200).optional(), excerpt: z.string().max(6000).optional() }).optional(),
  activity: z
    .object({
      game: z.string().max(40).optional(), level: z.string().max(40).optional(), goal: z.string().max(400).optional(),
      attempts: z.number().int().min(0).max(10_000).optional(), fails: z.number().int().min(0).max(10_000).optional(),
      failStreak: z.number().int().min(0).max(10_000).optional(), lastDetail: z.string().max(300).optional(),
      secondsOnLevel: z.number().int().min(0).max(86_400).optional(), hintsShown: z.number().int().min(0).max(50).optional(),
      hints: z.array(z.string().max(300)).max(6).optional(),
    })
    .optional(),
  /** Kids Zone: the Cambridge stage the child picked (1–6 Primary, 7 Lower Secondary). */
  stage: z.number().int().min(1).max(7).optional(),
  /** English course: where the learner is, and (for guests) who they said they are. */
  esl: z.object({
    week: z.number().int().min(1).max(36),
    band: z.enum(['tiny', 'little', 'starters', 'movers', 'flyers', 'key', 'preliminary', 'first']),
    accent: z.enum(['gb', 'us']),
    activityId: z.string().max(80).optional(),
    kind: z.enum(['echo', 'say', 'pick', 'sound', 'rhyme', 'spell', 'order', 'gap', 'story', 'talk', 'write', 'pairs', 'friends', 'fix']).optional(),
    /** Language Zuva may explain in (the English being practised never changes). */
    support: z.enum(['off', 'pt-MZ']).optional(),
    /** The talk or write task the learner is doing. */
    task: z.string().max(400).optional(),
    item: z.string().max(200).optional(),
    heard: z.string().max(200).optional(),
    guest: z.object({ name: z.string().trim().max(40).optional(), age: z.number().int().min(2).max(99).optional(), trial: z.boolean() }).optional(),
  }).optional(),
  /** Chinese ⇄ English courses: direction, unit, lesson and who the learner is. */
  lang: z.object({
    course: z.enum(['zh-for-en', 'en-for-zh']),
    unit: z.number().int().min(1).max(10),
    lessonId: z.string().regex(/^u\d{1,2}l\d$/).optional(),
    mode: z.enum(['adult', 'kid']),
    pinyin: z.boolean().optional(),
  }).optional(),
  /** Maths course: stage, unit and game on screen. */
  maths: z.object({
    stage: z.number().int().min(1).max(6),
    unitId: z.string().regex(/^s[1-6]-[a-z0-9]+$/).optional(),
    activityId: z.string().max(80).optional(),
    kind: z.enum(['sprint', 'choice', 'numberline', 'blocks', 'fraction', 'word', 'convince']).optional(),
    item: z.string().max(400).optional(),
    task: z.string().max(400).optional(),
    support: z.enum(['off', 'pt-MZ']).optional(),
    guest: z.object({ name: z.string().trim().max(40).optional(), age: z.number().int().min(2).max(99).optional(), trial: z.boolean() }).optional(),
  }).optional(),
});
export const zuvaSettingsSchema = z.object({ memoryEnabled: z.boolean() });

export const runSchema = z.object({
  language: z.enum(['java', 'kotlin', 'php', 'cpp', 'c', 'swift', 'go', 'bash']),
  code: z.string().min(1).max(20000),
  stdin: z.string().max(4000).optional(),
});

export const classroomSchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().max(1000).optional().default(''),
  level: levelSchema.default('beginner'),
  trackIds: z.array(z.string().max(60)).max(30).default([]),
});

export const joinClassSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, 'Codes are 6 letters or digits') });

export const assignmentSchema = z.object({
  title: z.string().trim().min(3).max(150),
  instructions: z.string().trim().min(3).max(10000),
  /** code | lesson | kids | task. Lesson and Kids Zone work ticks off by itself. */
  kind: z.enum(['code', 'lesson', 'kids', 'task']).default('code'),
  /** "track/lesson" for a lesson, a level key such as "launch:2" for the Kids Zone. */
  resource: z.string().trim().max(120).optional().default(''),
  /** Only these class members; empty means the whole class. */
  studentIds: z.array(z.string().max(40)).max(300).optional().default([]),
  language: z.string().max(20).default('python'),
  starterCode: z.string().max(10000).optional().default(''),
  rubric: z.string().max(4000).optional().default(''),
  dueAt: z.string().datetime({ offset: true }).nullable().optional(),
  maxScore: z.number().int().min(1).max(1000).default(100),
});

export const submissionSchema = z.object({
  code: z.string().max(30000).optional().default(''),
  text: z.string().max(10000).optional().default(''),
});

export const gradeSchema = z.object({
  score: z.number().min(0).max(1000),
  feedback: z.string().max(5000).optional().default(''),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(150),
  body: z.string().trim().min(3).max(5000),
});

export const messageSchema = z.object({ body: z.string().trim().min(1).max(2000) });

export const assistSchema = z.object({
  topic: z.string().trim().min(3).max(300),
  level: levelSchema,
  language: z.string().max(20).default('python'),
});

export const examSubmitSchema = z.object({
  attemptId: z.string().min(10).max(64),
  answers: z.record(z.string(), z.number().int().min(0).max(10)),
});

const promoCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,24}$/, 'Codes use 3–24 letters, digits or dashes');

export const checkoutSchema = z.object({
  plan: z.enum(['plus', 'academy']),
  period: z.enum(['monthly', 'yearly']),
  method: z.enum(['web', 'ecocash', 'onemoney']).default('web'),
  phone: z.string().regex(/^0\d{9}$/, 'Use a local number like 0771234567').optional(),
  promoCode: promoCode.optional(),
});

/** Card subscription through Stripe. requestId lets a retried click reuse the same checkout. */
export const stripeCheckoutSchema = z.object({
  plan: z.enum(['plus', 'academy']),
  period: z.enum(['monthly', 'yearly']),
  requestId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/).optional(),
});

export const promoQuoteSchema = z.object({
  code: promoCode,
  plan: z.enum(['plus', 'academy']),
  period: z.enum(['monthly', 'yearly']),
});

export const promoCreateSchema = z.object({
  code: promoCode,
  percentOff: z.number().int().min(1).max(100),
  plans: z.array(z.enum(['plus', 'academy'])).min(1).default(['plus', 'academy']),
  periods: z.array(z.enum(['monthly', 'yearly'])).min(1).default(['monthly', 'yearly']),
  maxUses: z.number().int().min(1).max(100000).nullable().optional(),
  expiresAt: z.string().date().nullable().optional(),
  description: z.string().trim().max(200).optional().default(''),
});

export const waitlistSchema = z.object({
  name: z.string().trim().max(80).optional().default(''),
  email,
  plan: z.enum(['premium']).default('premium'),
  note: z.string().trim().max(1000).optional().default(''),
});

export const scholarshipSchema = z.object({
  email,
  plan: z.enum(['plus', 'academy']),
  months: z.number().int().min(1).max(36),
  label: z.enum(['Full scholarship', 'Merit scholarship', 'Community grant', 'Strategic partner', 'Staff benefit', 'Beta tester']),
  reason: z.string().trim().max(500).optional().default(''),
});

const url = z.string().trim().max(500).url('Enter a full link starting with https://').refine((v) => /^https?:\/\//i.test(v), 'Links must start with http:// or https://');
const optionalUrl = z.union([url, z.literal('')]).optional().default('');

export const liveSessionSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(2000).optional().default(''),
  startsAt: z.string().datetime({ offset: true }),
  minutes: z.number().int().min(15).max(480).default(60),
  meetingUrl: optionalUrl,
  recordingUrl: optionalUrl,
});

export const sessionNotesSchema = z.object({
  notes: z.string().trim().min(20, 'Paste at least a few lines of notes or transcript').max(30000),
  recordingUrl: optionalUrl,
});

export const projectSchema = z.object({
  title: z.string().trim().min(1).max(100),
  language: z.string().min(1).max(20),
  code: z.string().max(60000),
  shared: z.boolean().optional(),
});

export const capstoneSchema = z.object({
  title: z.string().trim().min(3).max(150),
  careerId: z.string().max(60).nullable().optional(),
  summary: z.string().trim().max(4000).optional().default(''),
  stack: z.string().trim().max(300).optional().default(''),
  repoUrl: optionalUrl,
  demoUrl: optionalUrl,
  status: z.enum(['planning', 'building', 'review', 'completed']).default('planning'),
});

export const capstoneReviewSchema = z.object({
  feedback: z.string().trim().min(3).max(5000),
  grade: z.number().int().min(0).max(100).nullable().optional(),
  status: z.enum(['building', 'review', 'completed']),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(['student', 'teacher', 'admin']).optional(),
  plan: z.enum(['free', 'plus', 'academy']).optional(),
  planMonths: z.number().int().min(1).max(36).optional(),
  disabled: z.boolean().optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  subject: z.string().trim().min(3).max(150),
  body: z.string().trim().min(10).max(5000),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// ── Teaching platform ─────────────────────────────────────────────────────

export const inviteCreateSchema = z.object({
  label: z.string().trim().max(80).optional().default(''),
  classroomId: z.string().max(40).nullable().optional(),
  maxUses: z.number().int().min(1).max(1000).nullable().optional(),
  expiresInDays: z.number().int().min(1).max(365).nullable().optional(),
});

export const addTeacherSchema = z.union([
  z.object({ code: z.string().trim().regex(/^[A-Za-z0-9-]{4,32}$/, 'That invite code doesn’t look right') }),
  z.object({ teacherId: z.string().max(40) }),
]);

export const teacherSettingsSchema = z.object({ listed: z.boolean() });

export const lessonPlanRequestSchema = z.object({
  trackId: z.string().max(60),
  lessonSlugs: z.array(z.string().max(80)).max(5).optional().default([]),
  classroomId: z.string().max(40).nullable().optional(),
  minutes: z.number().int().min(20).max(240).default(60),
  focus: z.string().trim().max(600).optional().default(''),
});

const planItems = (max: number, len = 400) => z.array(z.string().trim().max(len)).max(max);
export const lessonPlanContentSchema = z.object({
  title: z.string().trim().min(3).max(150),
  overview: z.string().trim().max(1500),
  objectives: planItems(8),
  priorKnowledge: planItems(8),
  materials: planItems(12),
  timeline: z.array(z.object({ minutes: z.number().int().min(1).max(240), phase: z.string().trim().max(80), teacher: z.string().trim().max(800), learners: z.string().trim().max(800) })).max(12),
  differentiation: z.object({ support: planItems(6), stretch: planItems(6) }),
  assessment: planItems(8),
  homework: z.string().trim().max(800),
  resources: z.array(z.object({ title: z.string().trim().max(150), path: z.string().trim().max(200) })).max(10),
});
export const lessonPlanUpdateSchema = z.object({ content: lessonPlanContentSchema });

export const payoutRequestSchema = z.object({
  amountCents: z.number().int().min(500, 'The smallest payout is $5.00').max(10_000_000),
  method: z.enum(['ecocash', 'onemoney', 'innbucks', 'bank', 'other']),
  details: z.string().trim().min(5, 'Say where to send the money').max(300),
  note: z.string().trim().max(300).optional().default(''),
});

export const payoutDecisionSchema = z.object({
  /** Mobile-money or bank reference, for "paid". */
  reference: z.string().trim().max(120).optional().default(''),
  note: z.string().trim().max(300).optional().default(''),
});

export const walletEntrySchema = z.object({
  teacherId: z.string().max(40),
  kind: z.enum(['adjustment', 'payout']),
  amountCents: z.number().int().min(-10_000_000).max(10_000_000).refine((n) => n !== 0, 'Enter an amount'),
  note: z.string().trim().min(3, 'Say what this is for').max(300),
});

export const commissionOverrideSchema = z.object({
  /** Teachers who should share this payment's commission (empty = no commission). */
  teacherIds: z.array(z.string().max(40)).max(5),
  note: z.string().trim().min(3).max(300),
});

export const platformSettingsSchema = z.object({ commissionRatePercent: z.number().min(0).max(50) });

export const linkSchema = z.object({ teacherId: z.string().max(40), studentId: z.string().max(40) });

export const dataRowSchema = z.object({ values: z.record(z.string(), z.union([z.string(), z.number(), z.null()])) });

export const trafficSchema = z.object({
  p: z.string().max(300),
  r: z.string().max(500).optional().default(''),
  v: z.string().regex(/^[a-z0-9]{8,40}$/i),
  /** Time the learner spent on the previous page (ms, visible time only) and which page it was. */
  d: z.number().int().min(0).max(1_800_000).optional(),
  dp: z.string().max(300).optional(),
  /** The tab is closing: record the time on `dp` but don't count a new view. */
  x: z.boolean().optional(),
});

/** The sign-up wall was shown on a page (once per page per tab session). */
export const wallSchema = z.object({ p: z.string().max(300), v: z.string().regex(/^[a-z0-9]{8,40}$/i) });

export const certificateRevokeSchema = z.object({ reason: z.string().trim().min(3).max(300) });
/** A signed credential pasted or uploaded for checking (a VC-JWT is a few KB). */
export const credentialVerifySchema = z.object({ credential: z.string().trim().min(20).max(20000) });

/** Newsletter sign-up (double opt-in) and its confirmation. */
export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
  source: z.string().max(200).optional().default(''),
  turnstileToken: z.string().max(4096).optional(),
});
export const newsletterConfirmSchema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/) });
