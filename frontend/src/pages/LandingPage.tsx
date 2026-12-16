import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Compass,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { IS_DEMO_MODE } from '../config/demo';
import { DEMO_DEFAULT_USER_ID } from '../demo/demoData';
import { useAuth } from '../hooks/useAuth';
import { SKILL_CATEGORIES } from '../utils/constants';
import { checkApiHealth } from '../services/api';

export const LandingPage: React.FC = () => {
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const { isAuthenticated, loginDemo } = useAuth();
  const navigate = useNavigate();

  const handleLaunchDemo = async () => {
    if (isAuthenticated) {
      navigate('/dashboard');
      return;
    }
    setLaunchingDemo(true);
    try {
      await loginDemo(DEMO_DEFAULT_USER_ID);
      navigate('/dashboard');
    } finally {
      setLaunchingDemo(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    checkApiHealth()
      .then((res) => {
        if (mounted && res.success) setApiStatus('online');
      })
      .catch(() => {
        if (mounted) setApiStatus('offline');
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-brand-50/70 via-white to-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-5 flex flex-wrap items-center gap-2.5">
                <Badge variant="indigo">Peer-to-Peer Student Learning</Badge>
                <Badge
                  variant={
                    apiStatus === 'online'
                      ? 'emerald'
                      : apiStatus === 'offline'
                        ? 'slate'
                        : 'blue'
                  }
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      apiStatus === 'online'
                        ? 'bg-emerald-500'
                        : apiStatus === 'offline'
                          ? 'bg-slate-400'
                          : 'bg-blue-500'
                    }`}
                  />
                  {IS_DEMO_MODE
                    ? 'Interactive Demo Mode (Static Preview)'
                    : apiStatus === 'online'
                      ? 'Backend API Connected'
                      : apiStatus === 'offline'
                        ? 'API Offline (Start backend on :5000)'
                        : 'Checking API...'}
                </Badge>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-6xl">
                Learn Something.{' '}
                <span className="text-brand-600">Teach Something.</span>{' '}
                Grow Together.
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-navy-700">
                SkillSwap connects college and university students to exchange knowledge
                directly—no fees, no barriers. Trade what you already know for the skills
                you want to master next.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {IS_DEMO_MODE ? (
                  <Button
                    size="lg"
                    isLoading={launchingDemo}
                    onClick={() => void handleLaunchDemo()}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Launch Live Demo
                  </Button>
                ) : (
                  <Link to="/register">
                    <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Get Started Free
                    </Button>
                  </Link>
                )}
                <Link to="/explore">
                  <Button variant="outline" size="lg" leftIcon={<Compass className="h-4 w-4" />}>
                    Explore Student Skills
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-sm font-medium text-slate-600">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" />
                  Zero monetary transactions
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" />
                  Smart mutual skill matching
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" />
                  Verified peer reviews
                </span>
              </div>
            </div>

            {/* Concept Illustration Card */}
            <div className="lg:col-span-5">
              <Card className="border-brand-200/70 bg-white p-6 shadow-card-hover">
                <div className="mb-4 flex items-center justify-between">
                  <Badge variant="violet">
                    <Sparkles className="h-3.5 w-3.5" />
                    Mutual Skill Match Example
                  </Badge>
                  <span className="text-xs font-semibold text-brand-600">96% Match</span>
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Computer Science Student
                    </p>
                    <p className="mt-1 text-sm font-bold text-navy-900">Knows Python · Wants UI/UX Design</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="indigo">Teaches: Python (Advanced)</Badge>
                      <Badge variant="blue">Learns: UI/UX Design</Badge>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand-600">
                      <ArrowLeftRight className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Interaction Design Student
                    </p>
                    <p className="mt-1 text-sm font-bold text-navy-900">Knows UI/UX Design · Wants Python</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="indigo">Teaches: UI/UX Design (Expert)</Badge>
                      <Badge variant="blue">Learns: Python</Badge>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <Badge variant="blue">How SkillSwap Works</Badge>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
              Built for collaborative campus learning
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every module is structured to help students discover complementary peers, agree on an
              exchange, and learn together with accountability.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: BookOpen,
                title: '1. List Your Skills',
                desc: 'Add skills you can teach with your proficiency level and skills you want to learn.',
              },
              {
                icon: Sparkles,
                title: '2. Smart Matching',
                desc: 'Our transparent rule-based engine surfaces complementary students with availability alignment.',
              },
              {
                icon: MessageSquare,
                title: '3. Connect & Chat',
                desc: 'Send structured exchange requests, accept matches, and coordinate sessions via messaging.',
              },
              {
                icon: ShieldCheck,
                title: '4. Complete & Review',
                desc: 'Finish your exchange and leave verified peer feedback to build trust across campuses.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} interactive>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="border-t border-slate-200/70 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="violet">12 Skill Categories</Badge>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
                Learn across disciplines
              </h2>
            </div>
            <Link to="/explore">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Browse Explorer
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SKILL_CATEGORIES.map((category) => (
              <Card key={category.value} padding="sm" interactive className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Users className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-navy-800">{category.label}</span>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
