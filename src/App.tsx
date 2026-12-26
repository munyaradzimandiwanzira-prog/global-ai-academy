import { lazy, Suspense, useEffect } from 'react';
import { Link, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { RequireAuth, RequireRole } from '@/components/layout/guards';
import { RequireAccount } from '@/components/layout/SignupWall';
import { usePageViews } from '@/lib/traffic';
import { PageLoader } from '@/components/ui';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAuth } from '@/lib/auth';

const Home = lazy(() => import('@/pages/Home'));
const Tutorials = lazy(() => import('@/pages/Tutorials'));
const Courses = lazy(() => import('@/pages/Courses'));
const NewsletterConfirm = lazy(() => import('@/pages/newsletter/NewsletterConfirm'));
const TrackPage = lazy(() => import('@/pages/TrackPage'));
const LessonPage = lazy(() => import('@/pages/LessonPage'));
const PlaygroundPage = lazy(() => import('@/pages/PlaygroundPage'));
const Exercises = lazy(() => import('@/pages/Exercises'));
const Careers = lazy(() => import('@/pages/Careers'));
const CareerDetail = lazy(() => import('@/pages/CareerDetail'));
const Pricing = lazy(() => import('@/pages/Pricing'));
const BillingReturn = lazy(() => import('@/pages/BillingReturn'));
const Login = lazy(() => import('@/pages/auth/Login'));
const Signup = lazy(() => import('@/pages/auth/Signup'));
const Forgot = lazy(() => import('@/pages/auth/Forgot'));
const Reset = lazy(() => import('@/pages/auth/Reset'));
const VerifyEmail = lazy(() => import('@/pages/auth/VerifyEmail'));
const Dashboard = lazy(() => import('@/pages/student/Dashboard'));
const Settings = lazy(() => import('@/pages/student/Settings'));
const Certificates = lazy(() => import('@/pages/student/Certificates'));
const Exam = lazy(() => import('@/pages/student/Exam'));
const Leaderboard = lazy(() => import('@/pages/Leaderboard'));
const Verify = lazy(() => import('@/pages/Verify'));
const PapersPage = lazy(() => import('@/pages/papers/PapersPage'));
const PaperPage = lazy(() => import('@/pages/papers/PaperPage'));
const SkillsHub = lazy(() => import('@/pages/skills/SkillsHub'));
const SkillPage = lazy(() => import('@/pages/skills/SkillPage'));
const SubmitSkill = lazy(() => import('@/pages/skills/SubmitSkill'));
const MySkills = lazy(() => import('@/pages/skills/MySkills'));
const SecurityHub = lazy(() => import('@/pages/security/SecurityHub'));
const SecurityCourse = lazy(() => import('@/pages/security/SecurityCourse'));
const BriefPage = lazy(() => import('@/pages/security/BriefPage'));
const Classes = lazy(() => import('@/pages/classroom/Classes'));
const ClassroomPage = lazy(() => import('@/pages/classroom/ClassroomPage'));
const AssignmentPage = lazy(() => import('@/pages/classroom/AssignmentPage'));
const TeachHome = lazy(() => import('@/pages/teacher/TeachHome'));
const TeachStudents = lazy(() => import('@/pages/teacher/TeachStudents'));
const TeachStudent = lazy(() => import('@/pages/teacher/TeachStudent'));
const TeachInvites = lazy(() => import('@/pages/teacher/TeachInvites'));
const TeachPlans = lazy(() => import('@/pages/teacher/TeachPlans'));
const TeachPlan = lazy(() => import('@/pages/teacher/TeachPlan'));
const TeachZuva = lazy(() => import('@/pages/teacher/TeachZuva'));
const TeachWallet = lazy(() => import('@/pages/teacher/TeachWallet'));
const TeachTests = lazy(() => import('@/pages/teacher/TeachTests'));
const TeachTest = lazy(() => import('@/pages/teacher/TeachTest'));
const TeachGradebook = lazy(() => import('@/pages/teacher/TeachGradebook'));
const Teachers = lazy(() => import('@/pages/Teachers'));
const TeachCourses = lazy(() => import('@/pages/teacher/TeachCourses'));
const TeachCourse = lazy(() => import('@/pages/teacher/TeachCourse'));
const TeachMessages = lazy(() => import('@/pages/teacher/TeachMessages'));
const MyCourses = lazy(() => import('@/pages/student/MyCourses'));
const MyCourse = lazy(() => import('@/pages/student/MyCourse'));
const CourseLesson = lazy(() => import('@/pages/student/CourseLesson'));
const Inbox = lazy(() => import('@/pages/student/Inbox'));
const ParentReport = lazy(() => import('@/pages/ParentReport'));
const Unsubscribe = lazy(() => import('@/pages/ParentReport').then((m) => ({ default: m.Unsubscribe })));
const MyTests = lazy(() => import('@/pages/student/MyTests'));
const TakeTest = lazy(() => import('@/pages/student/TakeTest'));
const AdminHome = lazy(() => import('@/pages/admin/AdminHome'));
const KidsHome = lazy(() => import('@/features/kids/KidsHome'));
const KidsGame = lazy(() => import('@/features/kids/KidsGame'));
const BlockStudio = lazy(() => import('@/features/studio/BlockStudio'));
const KidsCurriculum = lazy(() => import('@/features/kids/KidsCurriculum'));
const CambridgeHub = lazy(() => import('@/pages/cambridge/CambridgeHub'));
const EslHome = lazy(() => import('@/pages/cambridge/EslHome'));
const EslWeek = lazy(() => import('@/pages/cambridge/EslWeek'));
const LanguagesHome = lazy(() => import('@/pages/languages/LanguagesHome'));
const LangCoursePage = lazy(() => import('@/pages/languages/LangCoursePage'));
const LangLessonPage = lazy(() => import('@/pages/languages/LangLessonPage'));
const LangTalkPage = lazy(() => import('@/pages/languages/LangTalkPage'));
const MathsHome = lazy(() => import('@/pages/cambridge/MathsHome'));
const MathsUnitPage = lazy(() => import('@/pages/cambridge/MathsUnit'));
const Contact = lazy(() => import('@/pages/Contact'));
const About = lazy(() => import('@/pages/About'));
const Legal = lazy(() => import('@/pages/Legal'));
const JoinTeacher = lazy(() => import('@/pages/JoinTeacher'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const StartPage = lazy(() => import('@/pages/practice/StartPage'));
const ReferenceIndex = lazy(() => import('@/pages/practice/ReferencePage').then((m) => ({ default: m.ReferenceIndex })));
const ReferencePage = lazy(() => import('@/pages/practice/ReferencePage'));
const QuizIndex = lazy(() => import('@/pages/practice/QuizPage').then((m) => ({ default: m.QuizIndex })));
const QuizPage = lazy(() => import('@/pages/practice/QuizPage'));
const ChallengesPage = lazy(() => import('@/pages/practice/ChallengesPage'));
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage'));
const SharedProjectPage = lazy(() => import('@/pages/ProjectsPage').then((m) => ({ default: m.SharedProjectPage })));
const CapstonePage = lazy(() => import('@/pages/student/CapstonePage'));
const GraphLabIndex = lazy(() => import('@/pages/lab/GraphLab').then((m) => ({ default: m.GraphLabIndex })));
const GraphLabScenario = lazy(() => import('@/pages/lab/GraphLab'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  usePageViews();
  return null;
}

/** Admins without two-step login act as learners until they enrol; tell them why the admin tools are missing. */
function AdminMfaBanner() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user?.mfaSetupRequired || pathname === '/settings') return null;
  return (
    <div role="status" className="border-b border-gold/40 bg-gold-100 text-night dark:bg-gold/15 dark:text-sand">
      <div className="container flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 text-sm">
        <p><strong className="font-semibold">Your admin tools are paused.</strong> Admin accounts need two-step login. It takes about two minutes.</p>
        <Link to="/settings#security" className="btn-primary btn-sm">Set up two-step login</Link>
      </div>
    </div>
  );
}

function SiteLayout({ footer = true }: { footer?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AdminMfaBanner />
      <main id="main" className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      {footer && <SiteFooter />}
    </div>
  );
}

function BareLayout() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          {/* Learning areas need a free account: signed-out visitors see the sign-up wall. */}
          <Route element={<RequireAccount />}>
            <Route path="tutorials" element={<Tutorials />} />
            <Route path="learn/:trackId" element={<TrackPage />} />
            <Route path="exercises" element={<Exercises />} />
            <Route path="start" element={<StartPage />} />
            <Route path="reference" element={<ReferenceIndex />} />
            <Route path="reference/:refId" element={<ReferencePage />} />
            <Route path="quiz" element={<QuizIndex />} />
            <Route path="quiz/:trackId" element={<QuizPage />} />
            <Route path="challenges" element={<ChallengesPage />} />
            <Route path="lab" element={<GraphLabIndex />} />
            <Route path="p/:slug" element={<SharedProjectPage />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="cambridge/esl" element={<EslHome />} />
            <Route path="cambridge/maths" element={<MathsHome />} />
            <Route path="languages" element={<LanguagesHome />} />
            <Route path="languages/:course" element={<LangCoursePage />} />
            <Route path="languages/:course/talk/:unit" element={<LangTalkPage />} />
          </Route>
          <Route path="courses" element={<Courses />} />
          <Route path="newsletter/confirm" element={<NewsletterConfirm />} />
          <Route path="careers" element={<Careers />} />
          <Route path="careers/:careerId" element={<CareerDetail />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="parents/report/:token" element={<ParentReport />} />
          <Route path="parents/unsubscribe/:token" element={<Unsubscribe />} />
          <Route path="join/:code" element={<JoinTeacher />} />
          <Route path="verify" element={<Verify />} />
          <Route path="papers" element={<PapersPage />} />
          <Route path="papers/:id" element={<PaperPage />} />
          <Route path="skills" element={<SkillsHub />} />
          <Route path="skills/submit" element={<SubmitSkill />} />
          <Route path="skills/:slug" element={<SkillPage />} />
          <Route path="security" element={<SecurityHub />} />
          <Route path="security/course" element={<SecurityCourse />} />
          <Route path="security/:day" element={<BriefPage />} />
          <Route path="verify/:id" element={<Verify />} />
          <Route path="contact" element={<Contact />} />
          <Route path="cambridge" element={<CambridgeHub />} />
          <Route path="about" element={<About />} />
          <Route path="privacy" element={<Legal kind="privacy" />} />
          <Route path="terms" element={<Legal kind="terms" />} />
          <Route path="credits" element={<Legal kind="credits" />} />
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<Signup />} />
          <Route path="forgot-password" element={<Forgot />} />
          <Route path="reset-password" element={<Reset />} />
          <Route path="verify-email" element={<VerifyEmail />} />

          <Route element={<RequireAuth />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tests" element={<MyTests />} />
            <Route path="tests/:id" element={<TakeTest />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="my-courses" element={<MyCourses />} />
            <Route path="my-courses/:id" element={<MyCourse />} />
            <Route path="my-courses/:id/:lessonId" element={<CourseLesson />} />
            <Route path="settings" element={<Settings />} />
            <Route path="certificates" element={<Certificates />} />
            <Route path="exam/:trackId" element={<Exam />} />
            <Route path="classes" element={<Classes />} />
            <Route path="classes/:id" element={<ClassroomPage />} />
            <Route path="assignments/:id" element={<AssignmentPage />} />
            <Route path="billing/return" element={<BillingReturn />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="capstone" element={<CapstonePage />} />
            <Route path="skills/mine" element={<MySkills />} />
          </Route>
          <Route element={<RequireRole roles={['teacher', 'admin']} />}>
            <Route path="teach" element={<TeachHome />} />
            <Route path="teach/students" element={<TeachStudents />} />
            <Route path="teach/students/:id" element={<TeachStudent />} />
            <Route path="teach/invites" element={<TeachInvites />} />
            <Route path="teach/plans" element={<TeachPlans />} />
            <Route path="teach/plans/:id" element={<TeachPlan />} />
            <Route path="teach/zuva" element={<TeachZuva />} />
            <Route path="teach/wallet" element={<TeachWallet />} />
            <Route path="teach/tests" element={<TeachTests />} />
            <Route path="teach/tests/:id" element={<TeachTest />} />
            <Route path="teach/gradebook" element={<TeachGradebook />} />
            <Route path="teach/courses" element={<TeachCourses />} />
            <Route path="teach/courses/:id" element={<TeachCourse />} />
            <Route path="teach/messages" element={<TeachMessages />} />
          </Route>
          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="admin/*" element={<AdminHome />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<SiteLayout footer={false} />}>
          <Route element={<RequireAccount />}>
            <Route path="learn/:trackId/:lessonSlug" element={<LessonPage />} />
            <Route path="playground" element={<PlaygroundPage />} />
            <Route path="cambridge/esl/week/:week" element={<EslWeek />} />
            <Route path="cambridge/maths/:unitId" element={<MathsUnitPage />} />
            <Route path="languages/:course/lesson/:lessonId" element={<LangLessonPage />} />
            <Route path="languages/:course/practice" element={<LangLessonPage practice />} />
            <Route path="compiler/:lang" element={<PlaygroundPage />} />
            <Route path="lab/:scenarioId" element={<GraphLabScenario />} />
          </Route>
        </Route>

        <Route element={<BareLayout />}>
          <Route element={<RequireAccount />}>
            <Route path="kids" element={<KidsHome />} />
            <Route path="kids/studio" element={<BlockStudio />} />
            <Route path="kids/:game" element={<KidsGame />} />
          </Route>
          {/* The stage map is for parents and teachers deciding, so it stays open. */}
          <Route path="kids/curriculum" element={<KidsCurriculum />} />
        </Route>
      </Routes>
    </>
  );
}
