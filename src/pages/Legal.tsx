import { SITE } from '@shared/config';
import { Markdown } from '@/components/Markdown';

const PRIVACY = `
_Last updated: December 2026. Written to follow Zimbabwe’s Cyber and Data Protection Act [Chapter 12:07] and Statutory Instrument 155 of 2024 — have it reviewed by a legal practitioner before relying on it._

## Who we are
${SITE.name} is the data controller for your account. Contact: ${SITE.contact.email} · ${SITE.contact.address}.

## What we collect
- **Account details:** your name, email, password (stored only as a salted hash — we can never see it), and optional town, school and bio.
- **Learning data:** lessons completed, exercise and challenge results, exam scores, XP and streaks, and code you choose to save.
- **Class and teacher data:** if you join a teacher (by invite code, by choosing them at sign-up, or through a class), that teacher can see your name, email, progress, Kids Zone stars and submitted work, and can ask our AI assistant Zuva for a short report on how you are doing. Teachers never see your private chats with Zuva. You can leave a teacher at any time from your dashboard.
- **English course (English with Zuva):** your level, accent choice, age if you give it, and every answer in the games (right or wrong, how long it took, how many tries) so Zuva can see what you find easy, hard or fun and choose the next game. When you press the microphone, the short recording is sent to OpenAI to be turned into text and then thrown away: we never store voice recordings. Zuva may send your teacher short notes about your English learning (never personal or family details) and a weekly summary; teachers do not see your chats. Guests who choose a test session have nothing saved. If you turn on Portuguese help, we also record when you looked at a Portuguese meaning, so Zuva can reduce the help as you improve.
- **Maths course (Cambridge Maths with Zuva):** your stage, age if you give it, help language, and every answer (right or wrong, time taken, tries and hints). Written “Convince me” explanations are sent to OpenAI for feedback and are not kept beyond the answer record. Zuva may send your teacher short notes about your maths learning.
- **Tests and homework from a teacher:** your answers, marks, time taken and whether you handed in late, kept so you and the teacher who set the work can track progress. Written answers are sent to OpenAI to suggest a mark from the teacher’s rubric; your teacher confirms every suggested mark.
- **Parents and guardians:** a name and email that you or your teacher add, used only for your teachers’ class announcements and progress reports. You can see and remove them in Settings, and they can unsubscribe from any email. Progress reports for parents contain learning facts (activity, marks, course progress) and a short summary written with OpenAI from those facts, never your Zuva chats. Report links expire after 60 days.
- **Courses from your teachers:** which lessons you finish and your quick-check answers and scores, visible to the teacher who made the course.
- **Teacher earnings:** when a learner linked to a teacher pays for a plan, part of the payment is credited to that teacher. We record which payment it came from.
- **Security data:** when and from which browser you signed in, so you can see and sign out your devices, and a log of security events (for example a failed sign-in).
- **Page counts:** we count which pages are visited, where visitors came from (the referring site), the country, and the type of device. We use no tracking cookies and store no IP addresses; a random id that lasts only for your browser tab is stored as a one-day hash, so visits can’t be linked from day to day. We also count how often the “create a free account” screen is shown on each page and how many accounts are created from it.
- **Newsletter (only if you sign up for it):** your email address, the page you signed up on, and when you asked and confirmed. We add you only after you press the link in our confirmation email. The list is kept with our email provider, Brevo; every email has a one-click unsubscribe link, and deleting your account removes your sign-up here.
- **How you use the platform (signed-in learners):** for each day, which pages of Global AI Academy you open, how many times, and how long each was open on screen. We use it to see which lessons help, where learners get stuck and which pages need improving, and to make Zuva’s suggestions fit you. It stays inside Global AI Academy: we never sell it, never use it for advertising, use no third-party trackers, and teachers and parents don’t see it. It is kept for about 13 months, is included when you download your data, and is deleted with your account. We record none of this if your browser sends Global Privacy Control or Do Not Track.
- **Payments:** handled by Paynow Zimbabwe. We store the plan, amount, status and reference — never your card number or PIN.

## Why we use it
To run your account and save your progress (our contract with you), issue and verify certificates, let your teachers support you, understand how the platform is used so we can improve lessons and tools (our legitimate interest, and what you agree to at sign-up), keep the service safe from abuse (our legitimate interest — for example rate limits and bot checks), and meet legal duties such as keeping payment records.

## Who helps us
We use a few trusted processors, each only for its job: **Cloudflare** (hosting, database, security), **OpenAI** (AI hints, tutor and pre-marking — only the code and question you send; in the English course also short voice recordings to turn into text, and words to read aloud or draw), **Brevo** (account emails), **Paynow** (payments). When you choose a password, we check it against known data breaches by sending only the first 5 characters of a one-way hash to Have I Been Pwned — never the password itself. Some processors are outside Zimbabwe; we only use providers with strong security commitments.

## Children
Kids Zone games work without an account. To create an account, learners under 18 need a parent’s or guardian’s agreement, which they confirm at sign-up. Parents can contact us at any time to see, correct or delete their child’s data.

## Your rights
- **See and take your data:** Settings → Your data → *Download my data* gives you everything as one file.
- **Correct it:** edit your profile in Settings, or ask us.
- **Delete it:** Settings → Your data → *Delete my account* erases your profile and learning history straight away. Payment records are kept, without your name, for as long as tax law requires.
- **Object or complain:** write to us first; you may also complain to the Data Protection Authority (POTRAZ).

## How long we keep it
While your account is open. Deleted accounts are erased at once; backup history rolls over within 30 days. Payment records are kept for as long as tax law requires.

## Security
Passwords are hashed (PBKDF2) and checked against known breaches; you can turn on two-step login with an authenticator app (admins must); sessions use secure, HttpOnly cookies; code you run stays in a sandbox in your own browser; and all traffic is encrypted. If a breach ever affects your data, we will tell you and the regulator promptly.
`;

const TERMS = `
_Last updated: October 2026. This is a starting template — have it reviewed by a legal practitioner before launch._

## Using the Academy
Be respectful in classes and discussions. Don’t share your account, attempt to break the platform, or submit someone else’s work as your own.

## Code and content
Code you write is yours. Lesson content is © ${SITE.name} and may be used for personal learning and classroom teaching.

## AI features
AI hints, tutoring and pre-marking can be wrong. Treat them as guidance; your teacher’s grade is final.

## Plans and payments
Paid plans run for the period you buy (monthly or yearly) and do not renew automatically. Contact us within 7 days if you were charged in error.

## Certificates
Certificates confirm that you passed an online exam on the Academy. We may revoke a certificate obtained dishonestly.

## Changes
We may update these terms; we’ll announce significant changes on the site.
`;


const CREDITS = `
${SITE.name} builds on open educational material. We are grateful to the authors below. Where we adapt their work, we rewrite it in our own voice, port the code to run in your browser, and add our own examples, exercises and tests.

## AI Engineering from Scratch

Parts of these tracks are adapted, rewritten and extended from *[AI Engineering from Scratch](https://github.com/rohitg00/ai-engineering-from-scratch)* by Rohit Ghumare:

| Track | Adapted from |
|---|---|
| [Deep Learning from Scratch](/learn/deep-learning) | Phase 3: Deep Learning Core |
| [Transformers & Tiny LLMs](/learn/transformers) | Phase 7: Transformers Deep Dive and Phase 10: LLMs from Scratch |
| [Machine Learning](/learn/machine-learning): trees, boosting, KNN and SVMs, tuning, imbalanced data, anomaly detection | Phase 2: ML Fundamentals |

Its license:

> MIT License
>
> Copyright (c) 2026 Rohit Ghumare
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

The rest of the lesson content is © ${SITE.name}.


## Block Studio

The [Kids Zone Block Studio](/kids/studio) uses [Blockly](https://github.com/RaspberryPiFoundation/blockly), the open-source block editor first made by Google, under the [Apache License 2.0](/blockly-media/LICENSE.txt). The studio's runtime, stage, characters and backdrops are our own. Block Studio is not connected to Scratch or the MIT Media Lab.
`;

const PAGES = {
  privacy: { title: 'Privacy policy', body: PRIVACY },
  terms: { title: 'Terms of use', body: TERMS },
  credits: { title: 'Credits & licenses', body: CREDITS },
} as const;

export default function Legal({ kind }: { kind: keyof typeof PAGES }) {
  return (
    <div className="container max-w-3xl py-12">
      <h1 className="mb-6 text-4xl font-bold">{PAGES[kind].title}</h1>
      <Markdown>{PAGES[kind].body}</Markdown>
    </div>
  );
}
