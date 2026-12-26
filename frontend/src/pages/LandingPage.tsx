import {
  ArrowRight,
  Ear,
  HeartHandshake,
  MessageSquareHeart,
  Mic,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  PauseCircle,
  BrainCircuit,
} from 'lucide-react';
import type { HealthResponse } from '../types';

interface LandingPageProps {
  onStartSimulation: () => void;
  isStarting: boolean;
  startError: string | null;
  health: HealthResponse | null;
  healthError: string | null;
}

const LEARNING_OBJECTIVES = [
  {
    step: '01',
    icon: MessageSquareHeart,
    title: 'Empathetic Communication',
    description:
      'Practice calm, adult-to-adult phrasing that validates emotions before suggesting care tasks.',
  },
  {
    step: '02',
    icon: Ear,
    title: 'Active Listening & Memory',
    description:
      'Uncover concerns Margaret shares—slipping, feeling cold, or privacy—and follow up genuinely.',
  },
  {
    step: '03',
    icon: UserCheck,
    title: 'Consent & Right to Refuse',
    description:
      'Never scored on forcing a shower. Respecting refusal and offering choices builds real trust.',
  },
  {
    step: '04',
    icon: Mic,
    title: 'Natural Voice or Text Mode',
    description:
      'Speak using browser speech recognition with voice picker and speed controls, or type seamlessly.',
  },
];

const CARE_PILLARS = [
  {
    icon: UserCheck,
    title: 'Dignity Over Compliance',
    text: 'Margaret always retains the right to decline. Accepting a gentle "no" is explicitly recognized as strong person-centred care.',
  },
  {
    icon: BrainCircuit,
    title: 'Verified Session Memory',
    text: 'Every concern, preference, and offer is tracked strictly from your real conversation—never fabricated or invented.',
  },
  {
    icon: PauseCircle,
    title: 'Zero-Penalty Wellbeing Pause',
    text: 'If a learner feels overwhelmed or requests a break, roleplay pauses immediately with supportive trainer guidance.',
  },
];

export function LandingPage({
  onStartSimulation,
  isStarting,
  startError,
  health,
  healthError,
}: LandingPageProps) {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      {/* Editorial Hero Section */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="animate-fade-up lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#BFD4C9] bg-[#E8F0EC] px-3.5 py-1.5 text-xs font-semibold text-[#2E5040]">
            <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
            Human-Centred Care Communication Simulator
          </div>

          <h1 className="mt-5 text-3xl font-bold leading-[1.12] tracking-tight text-[#16243F] sm:text-5xl">
            Lead with empathy, listen with{' '}
            <span className="font-serif font-semibold italic text-[#416180]">dignity</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#435066] sm:text-[17px]">
            Step into a realistic conversation with <strong>Margaret Holloway</strong>—a fictional
            82-year-old retired florist experiencing mild memory loss who is reluctant to take a
            shower today. Practice patience, active listening, and informed consent before task.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartSimulation}
              disabled={isStarting}
              className="group inline-flex items-center gap-2.5 rounded-2xl bg-[#16243F] px-7 py-3.5 text-sm font-semibold text-[#F7F4EE] shadow-[0_12px_28px_-10px_rgba(22,36,63,0.45)] transition hover:-translate-y-0.5 hover:bg-[#263B61] disabled:cursor-not-allowed disabled:opacity-65 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16243F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EE]"
            >
              <span>{isStarting ? 'Starting Simulation…' : 'Start Simulation'}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>

            {health ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E3DCD0] bg-white/90 px-3.5 py-2 text-xs font-medium text-[#435066] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#4A6F5F]" />
                {health.active_provider === 'fallback'
                  ? 'Ready — local rule-based engine active'
                  : `Ready — ${health.active_provider} provider connected`}
              </span>
            ) : healthError ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E8D5B2] bg-[#FBF3E2] px-3.5 py-2 text-xs font-medium text-[#865611]">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Backend unreachable — check server on port 8000
              </span>
            ) : null}
          </div>

          {startError && (
            <div
              role="alert"
              className="mt-4 flex max-w-xl items-start gap-2 rounded-xl border border-[#E7C6C4] bg-[#F9E9E8] px-4 py-3 text-xs leading-relaxed text-[#883330]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{startError}</span>
            </div>
          )}
        </div>

        {/* Layered Editorial Photography Showcase */}
        <div className="animate-fade-up relative lg:col-span-6 [animation-delay:80ms]">
          <div className="overflow-hidden rounded-[28px] border border-[#E3DCD0] bg-white p-2 shadow-[0_28px_60px_-28px_rgba(22,36,63,0.28)]">
            <div className="relative overflow-hidden rounded-[22px]">
              <img
                src="/images/hero-sunlit-room.jpg"
                alt="Sunlit sitting room with cream armchair, sage knit blanket, porcelain cup of tea, and fresh daffodils"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#16243F]/45 via-transparent to-transparent" />
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#16243F] backdrop-blur-sm">
                Fictional Care Setting · Mid-Morning
              </span>
            </div>
          </div>

          {/* Overlapping Margaret Portrait & Quote Card */}
          <div className="editorial-card-elevated relative mx-3 -mt-14 rounded-3xl p-4 sm:mx-6 sm:-mt-16 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src="/images/margaret-portrait.jpg"
                alt="Margaret Holloway, fictional 82-year-old retired village florist"
                className="h-20 w-20 shrink-0 rounded-2xl border-2 border-white object-cover shadow-md ring-2 ring-[#BFD4C9]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#16243F]">Margaret Holloway, 82</h2>
                  <span className="rounded-full border border-[#BFD4C9] bg-[#E8F0EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#2E5040]">
                    Fictional Persona
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#5B687D]">
                  Retired village florist · Mild memory loss · Values choice &amp; privacy
                </p>
                <blockquote className="mt-2 border-l-2 border-[#4A6F5F]/60 pl-3 font-serif text-[14.5px] italic leading-snug text-[#223452]">
                  “Oh, I don’t think so, dear. I’m quite comfortable here. Do I really need one today?”
                </blockquote>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Story Band with Warm Tea Detail Photo */}
      <section className="editorial-card mt-16 overflow-hidden rounded-[28px] lg:mt-20">
        <div className="grid items-center lg:grid-cols-12">
          <div className="relative h-full lg:col-span-5">
            <img
              src="/images/care-listening-detail.jpg"
              alt="Older person's hands resting beside a warm ceramic cup of tea and lavender sprig in morning window light"
              className="h-64 w-full object-cover lg:h-full"
            />
          </div>

          <div className="p-6 sm:p-10 lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4A6F5F]">
              Why This Simulator Feels Different
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[#16243F] sm:text-3xl">
              An unhurried conversation changes everything
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#435066]">
              Designed for human-centred elderly care education, every session tracks real memory,
              emotional rapport, and verbal cues—turning hesitation into a learning moment without
              ever penalizing respect or self-care.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {CARE_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-[#EDE7DC] bg-[#FAF8F4] p-4"
                  >
                    <Icon className="h-5 w-5 text-[#416180]" aria-hidden="true" />
                    <h3 className="mt-3 text-xs font-bold text-[#16243F]">{pillar.title}</h3>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#525E73]">
                      {pillar.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Learning objectives */}
      <section className="mt-16" aria-labelledby="objectives-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#416180]">
              Assessment Pillars
            </p>
            <h2
              id="objectives-heading"
              className="mt-1 text-2xl font-bold tracking-tight text-[#16243F]"
            >
              Learning Objectives
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#525E73]">
              Every completed session produces an evidence-based report quoting your actual
              messages—plus a live Comfort &amp; Trust trajectory chart.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEARNING_OBJECTIVES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="editorial-card group rounded-2xl p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#BFD4C9]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF1F6] text-[#35516B] transition group-hover:bg-[#E8F0EC] group-hover:text-[#2E5040]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-serif text-lg font-semibold text-[#C9C1B2]">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#16243F]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#525E73]">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy & Responsible AI Notice */}
      <section className="mt-12 rounded-3xl border border-[#E3DCD0] bg-[#EFEAE0]/75 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#4A6F5F] shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="text-xs leading-relaxed text-[#435066]">
            <h3 className="text-sm font-semibold text-[#16243F]">
              Privacy &amp; Fictional-Data Notice
            </h3>
            <p className="mt-1">
              Margaret is an entirely fictional character created for elderly care communication
              training. Please do not enter real resident names, personal medical details, or
              clinical records. Sessions are isolated in temporary memory only and do not constitute
              real care services or medical advice.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
