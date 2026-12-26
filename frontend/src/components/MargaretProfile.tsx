import { CheckCircle2, Heart, Info, MessageCircle, Shield, TrendingUp } from 'lucide-react';
import type { EmotionalState, MargaretProfile as MargaretProfileData, SessionMemorySnapshot } from '../types';
import { RapportChart } from './RapportChart';

interface MargaretProfileProps {
  profile: MargaretProfileData;
  memory: SessionMemorySnapshot;
  isSpeaking: boolean;
  toneHint: string;
}

const STATE_STYLES: Record<EmotionalState, { label: string; dot: string; badge: string; ring: string }> = {
  calm: {
    label: 'Calm',
    dot: 'bg-[#4A6F5F]',
    badge: 'bg-[#E8F0EC] text-[#2F5242] border-[#BFD4C9]',
    ring: 'ring-[#BFD4C9]',
  },
  warm: {
    label: 'Warm',
    dot: 'bg-[#3D6E58]',
    badge: 'bg-[#E8F0EC] text-[#254A39] border-[#A7C7B7]',
    ring: 'ring-[#8CB8A1]',
  },
  reassured: {
    label: 'Reassured',
    dot: 'bg-[#4A6F5F]',
    badge: 'bg-[#E8F0EC] text-[#254A39] border-[#A7C7B7]',
    ring: 'ring-[#7CAE95]',
  },
  hesitant: {
    label: 'Hesitant',
    dot: 'bg-[#B07A22]',
    badge: 'bg-[#FBF3E2] text-[#865611] border-[#E8D5B2]',
    ring: 'ring-[#DFC086]',
  },
  anxious: {
    label: 'Anxious',
    dot: 'bg-[#B07A22]',
    badge: 'bg-[#FBF3E2] text-[#865611] border-[#E8D5B2]',
    ring: 'ring-[#DFC086]',
  },
  guarded: {
    label: 'Guarded',
    dot: 'bg-[#B07A22]',
    badge: 'bg-[#FBF3E2] text-[#865611] border-[#E8D5B2]',
    ring: 'ring-[#D4A75A]',
  },
  uncomfortable: {
    label: 'Uncomfortable',
    dot: 'bg-[#A64844]',
    badge: 'bg-[#F9E9E8] text-[#883330] border-[#E7C6C4]',
    ring: 'ring-[#D89A97]',
  },
  resistant: {
    label: 'Resistant',
    dot: 'bg-[#A64844]',
    badge: 'bg-[#F9E9E8] text-[#883330] border-[#E7C6C4]',
    ring: 'ring-[#C97B78]',
  },
  paused: {
    label: 'Paused',
    dot: 'bg-[#416180]',
    badge: 'bg-[#EBF1F6] text-[#2E4B66] border-[#C5D4E3]',
    ring: 'ring-[#B5C9DC]',
  },
};

export function MargaretProfile({
  profile,
  memory,
  isSpeaking,
  toneHint,
}: MargaretProfileProps) {
  const style = STATE_STYLES[memory.emotional_state] ?? STATE_STYLES.calm;

  return (
    <aside className="flex flex-col gap-4">
      {/* Editorial portrait profile card */}
      <div className="editorial-card overflow-hidden rounded-3xl">
        {/* Soft banner backdrop with Margaret's room photo */}
        <div className="relative h-24 w-full overflow-hidden">
          <img
            src="/images/hero-sunlit-room.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/35 to-[#16243F]/20" />
          <span
            className={`absolute right-3.5 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${style.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            {style.label}
          </span>
        </div>

        <div className="px-5 pb-5">
          <div className="-mt-11 flex items-end gap-3.5">
            <div className="relative shrink-0">
              <img
                src="/images/margaret-portrait.jpg"
                alt="Margaret Holloway, fictional 82-year-old woman"
                className={`h-20 w-20 rounded-2xl border-2 border-white object-cover shadow-md ring-2 transition-all duration-500 ${style.ring} ${
                  isSpeaking ? 'portrait-speaking' : ''
                }`}
              />
              {isSpeaking && (
                <span
                  className="absolute -bottom-1 -right-1 flex h-6 items-end gap-[2px] rounded-full border-2 border-white bg-[#16243F] px-1.5 py-1 shadow-sm"
                  aria-label="Margaret is speaking"
                >
                  <span className="voice-bar h-3 w-[2px] rounded-full bg-[#F7F4EE]" />
                  <span className="voice-bar h-3 w-[2px] rounded-full bg-[#F7F4EE]" />
                  <span className="voice-bar h-3 w-[2px] rounded-full bg-[#F7F4EE]" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 pb-1">
              <h2 className="truncate text-base font-bold text-[#16243F]">{profile.name}</h2>
              <p className="text-xs text-[#5B687D]">
                Age {profile.age} · Fictional resident
                {isSpeaking && <span className="ml-1.5 font-semibold text-[#416180]">· Speaking</span>}
              </p>
            </div>
          </div>

          <p className="mt-3.5 text-[12.5px] leading-relaxed text-[#435066]">{profile.background}</p>

          <div className="mt-3.5 rounded-2xl border border-[#EDE7DC] bg-[#F7F4EE] p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5B687D]">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              Current Context
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#39465C]">{profile.current_situation}</p>
            <p className="mt-1.5 text-[11px] font-medium text-[#416180]">Tone cue: {toneHint}</p>
          </div>

          {/* Live rapport indicators */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#EDE7DC] bg-white p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#5B687D]">
                <span>Comfort</span>
                <span className="font-bold text-[#16243F]">{memory.comfort_level}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE4D9]">
                <div
                  className="h-full rounded-full bg-[#4A6F5F] transition-all duration-500"
                  style={{ width: `${memory.comfort_level}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#EDE7DC] bg-white p-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#5B687D]">
                <span>Trust</span>
                <span className="font-bold text-[#16243F]">{memory.trust_level}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE4D9]">
                <div
                  className="h-full rounded-full bg-[#416180] transition-all duration-500"
                  style={{ width: `${memory.trust_level}%` }}
                />
              </div>
            </div>
          </div>

          {/* Live Rapport Trajectory sparkline */}
          <div className="mt-3 rounded-xl border border-[#EDE7DC] bg-[#FAF8F4] p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#5B687D]">
              <TrendingUp className="h-3.5 w-3.5 text-[#4A6F5F]" aria-hidden="true" />
              Live Rapport Trend
            </p>
            <RapportChart points={memory.rapport_history ?? []} compact />
          </div>
        </div>
      </div>

      {/* Live session memory panel */}
      <div className="editorial-card rounded-3xl p-5">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.07em] text-[#16243F]">
          <MessageCircle className="h-4 w-4 text-[#416180]" aria-hidden="true" />
          Session Memory
        </h3>
        <p className="mt-1 text-[11px] text-[#647187]">
          Tracks only concerns, preferences, and offers actually shared in this session.
        </p>

        <div className="mt-4 space-y-3.5 text-xs">
          <div>
            <p className="font-semibold text-[#334157]">Margaret’s Stated Concerns</p>
            {memory.stated_concerns.length === 0 ? (
              <p className="mt-1 italic text-[#7A8599]">None shared yet — ask gentle open questions.</p>
            ) : (
              <ul className="mt-1.5 space-y-1.5">
                {memory.stated_concerns.map((concern) => {
                  const addressed = memory.acknowledged_concerns.includes(concern);
                  return (
                    <li
                      key={concern}
                      className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 transition ${
                        addressed
                          ? 'border-[#BFD4C9] bg-[#E8F0EC] text-[#264838]'
                          : 'border-[#E8D5B2] bg-[#FBF3E2] text-[#7A4E10]'
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          addressed ? 'text-[#4A6F5F]' : 'text-[#C28D35]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {concern}
                        {addressed && <span className="ml-1 font-semibold">(addressed)</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {memory.student_offers.length > 0 && (
            <div>
              <p className="font-semibold text-[#334157]">Options Offered</p>
              <ul className="mt-1.5 space-y-1">
                {memory.student_offers.map((offer) => (
                  <li key={offer} className="flex items-start gap-2 text-[#435066]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#416180]" />
                    <span>{offer}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {memory.refusal_respected && (
            <div className="flex items-center gap-2 rounded-xl border border-[#BFD4C9] bg-[#E8F0EC] px-3 py-2 text-[#264838]">
              <Heart className="h-4 w-4 shrink-0 text-[#4A6F5F]" aria-hidden="true" />
              <span className="font-semibold">Refusal respected — positive care practice.</span>
            </div>
          )}

          <div>
            <p className="font-semibold text-[#334157]">Core Values to Honour</p>
            <ul className="mt-1.5 space-y-1 text-[#525E73]">
              {profile.core_values.map((val) => (
                <li key={val} className="flex items-start gap-2">
                  <Shield className="mt-0.5 h-3 w-3 shrink-0 text-[#4A6F5F]" aria-hidden="true" />
                  <span>{val}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </aside>
  );
}
