import { useState } from 'react';
import {
  Award,
  Briefcase,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RotateCcw,
  Save,
  Wrench,
  X,
} from 'lucide-react';
import type { MasterProfile } from '../types';
import { DEFAULT_MASTER_PROFILE } from '../data/profile';

interface MasterProfileViewProps {
  profile: MasterProfile;
  onChange: (next: MasterProfile) => void;
  onNotify: (msg: string) => void;
}

const HERO_BANNER = '/src/assets/images/profile_hero_banner_1798274018298.jpg';
const AVATAR_IMG = '/src/assets/images/profile_avatar_1798274018232.jpg';
const HYDROGEN_IMG = '/src/assets/images/profile_hydrogen_card_1798274019275.jpg';
const AUTOSTORE_IMG = '/src/assets/images/profile_autostore_card_1798274020096.jpg';
const POLYMER_IMG = '/src/assets/images/profile_polymer_card_1798274020313.jpg';

const DOMAIN_CARDS = [
  {
    key: 'hydrogen',
    label: 'Hydrogen & Cryogenics',
    accentClass: 'text-[#9b1c31]',
    barClass: 'bg-gradient-to-r from-[#9b1c31] to-[#c24159]',
    surfaceClass: 'from-[#fdf2f4] to-white',
    title: 'Type IV Vessels & 77 K Testing',
    subtitle: 'Voith Composites · KIT Karlsruhe',
    image: HYDROGEN_IMG,
    alt: 'Type IV hydrogen pressure vessel composite cutaway',
    caption: 'Thermoplastic liner research, permeation modeling, and cryogenic thermal cycling validation.',
  },
  {
    key: 'logistics',
    label: 'Automated Intralogistics',
    accentClass: 'text-[#0f766e]',
    barClass: 'bg-gradient-to-r from-[#0f766e] to-[#14b8a6]',
    surfaceClass: 'from-[#effaf9] to-white',
    title: 'AutoStore & SAP MM Operations',
    subtitle: 'SCA Logistics & Fulfillment',
    image: AUTOSTORE_IMG,
    alt: 'Automated AutoStore warehouse robotics grid',
    caption: 'Two distinct positions covering shift-level material flow and SWISSLOG warehouse automation.',
  },
  {
    key: 'polymers',
    label: 'Polymers & Elastomers',
    accentClass: 'text-[#b45309]',
    barClass: 'bg-gradient-to-r from-[#b45309] to-[#f59e0b]',
    surfaceClass: 'from-[#fef8ed] to-white',
    title: 'Composite & Tensile Characterization',
    subtitle: 'TE Connectivity Raychem · Lab Testing',
    image: POLYMER_IMG,
    alt: 'Carbon fiber and polymer tensile testing specimens',
    caption: 'ISO 527 / ISO 604 testing, DSC/TGA/DMA thermal analysis, and extrusion process quality.',
  },
];

export function MasterProfileView({ profile, onChange, onNotify }: MasterProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<MasterProfile>(profile);

  const startEdit = () => {
    setDraft(profile);
    setEditing(true);
  };

  const cancelEdit = () => {
    setDraft(profile);
    setEditing(false);
  };

  const saveEdit = () => {
    onChange(draft);
    setEditing(false);
    onNotify('Master profile saved on this device.');
  };

  const resetDefault = () => {
    onChange(DEFAULT_MASTER_PROFILE);
    setDraft(DEFAULT_MASTER_PROFILE);
    setEditing(false);
    onNotify('Master profile restored to default.');
  };

  const skillItems = profile.skills
    .split(/[,;·•]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Visual Editorial Hero Banner */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="relative h-44 sm:h-52 w-full bg-gradient-to-r from-[#3a0d18] via-[#7d1527] to-[#1e293b]">
          <img
            src={HERO_BANNER}
            alt="Materials engineering laboratory workspace"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1f0a10]/90 via-[#380e19]/45 to-transparent" />
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-black/40 backdrop-blur-md hover:bg-black/55 border border-white/25 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] border border-white/20 rounded-md whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save profile
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={resetDefault}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-black/40 backdrop-blur-md hover:bg-black/55 border border-white/25 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] border border-white/20 rounded-md whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit profile
                </button>
              </>
            )}
          </div>
          <div className="absolute bottom-4 left-5 right-5 flex items-end gap-4 sm:gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border-2 border-white/85 shadow-lg shrink-0 bg-[#521322]">
              <img
                src={AVATAR_IMG}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 pb-1 text-white">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#ffd4dc]">
                Master Candidate Profile
              </p>
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight truncate">
                {profile.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-white/90 truncate">
                Materials &amp; Production Engineer · Composites, Hydrogen &amp; Automated Logistics
              </p>
            </div>
          </div>
        </div>

        {/* Clean contact strip */}
        <div className="px-6 py-3.5 bg-gradient-to-r from-[#fff8f9] via-white to-[#f6fbfa] border-t border-[#ebdadd] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#4e383f]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#9b1c31]" />
            {profile.city}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#0f766e]" />
            {profile.phone}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#b45309]" />
            {profile.email}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#1d4ed8]" />
            {profile.languages}
          </span>
        </div>
      </section>

      {editing ? (
        <section className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">Full name</span>
              <input
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">City & Country</span>
              <input
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">Phone</span>
              <input
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">Email</span>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">Professional profile summary</span>
              <textarea
                rows={4}
                value={draft.summary}
                onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">Knowledge & skills (comma-separated)</span>
              <textarea
                rows={3}
                value={draft.skills}
                onChange={(e) => setDraft({ ...draft, skills: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">Languages</span>
              <input
                value={draft.languages}
                onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#4e383f] mb-1.5">LinkedIn</span>
              <input
                value={draft.linkedin}
                onChange={(e) => setDraft({ ...draft, linkedin: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#d8bec5] rounded-md"
              />
            </label>
          </div>
        </section>
      ) : (
        <>
          {/* Summary + Education split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-7 glass-panel rounded-2xl p-6 bg-gradient-to-br from-white/95 to-[#fdf3f5]/90">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ebdadd]">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#9b1c31]" />
                  <h2 className="text-base font-semibold text-[#211519]">Executive summary</h2>
                </div>
                <span className="text-xs font-medium text-[#9b1c31]">Baseline source</span>
              </div>
              <p className="text-sm text-[#3c2b30] leading-relaxed mt-4">{profile.summary}</p>
              <p className="text-xs text-[#6e565d] mt-4 pt-3 border-t border-[#ebdadd]">
                {profile.notes}
              </p>
            </section>

            <section className="lg:col-span-5 glass-panel rounded-2xl p-6 bg-gradient-to-br from-white/95 to-[#f0f7fb]/90">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#dfeaf0]">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#1d4ed8]" />
                  <h2 className="text-base font-semibold text-[#211519]">Education</h2>
                </div>
                <span className="text-xs font-medium text-[#1d4ed8]">Academic</span>
              </div>
              <div className="mt-4 divide-y divide-[#e8eff4]">
                {profile.education.map((edu) => (
                  <div key={edu.degree} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-sm font-semibold text-[#211519]">{edu.degree}</div>
                    <div className="text-xs text-[#4f5e6e] mt-0.5">
                      {edu.institution} ·{' '}
                      <span className="font-semibold text-[#1d4ed8]">{edu.period}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Colorful 3-Domain Visual Showcase */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DOMAIN_CARDS.map((card) => (
              <article
                key={card.key}
                className={`glass-panel rounded-2xl overflow-hidden bg-gradient-to-b ${card.surfaceClass} flex flex-col`}
              >
                <div className={`h-1.5 w-full ${card.barClass}`} />
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#efe4e7]">
                  <img
                    src={card.image}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${card.accentClass}`}>
                    {card.label}
                  </div>
                  <h3 className="text-base font-semibold text-[#211519] mt-1">{card.title}</h3>
                  <div className="text-xs text-[#6d5960] mt-0.5">{card.subtitle}</div>
                  <p className="text-xs text-[#4a363c] leading-relaxed mt-2.5 flex-1">{card.caption}</p>
                </div>
              </article>
            ))}
          </div>

          {/* SCA Logistics — strictly two separate positions */}
          <section className="glass-panel rounded-2xl p-6 bg-gradient-to-r from-[#effaf9]/90 via-white/95 to-[#f5fbfa]/90">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#d4e9e6]">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0f766e]" />
                <h2 className="text-base font-semibold text-[#211519]">
                  SCA Logistics and Fulfillment
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#0f766e]">Two separate positions</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              {profile.scaPositions.map((pos, idx) => (
                <div key={pos.title} className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#163432]">
                    {idx + 1}. {pos.title}
                  </h3>
                  <p className="text-xs font-medium text-[#0f766e]">{pos.period}</p>
                  <p className="text-sm text-[#3c4d4c] leading-relaxed">{pos.details}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Engineering Experience + Skills Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 glass-panel rounded-2xl p-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#ebdadd]">
                <Briefcase className="w-4 h-4 text-[#9b1c31]" />
                <h2 className="text-base font-semibold text-[#211519]">Engineering experience</h2>
              </div>
              <div className="divide-y divide-[#f2e6e9] mt-1">
                {profile.engineeringExperience.map((item) => (
                  <div key={item.id} className="py-4 first:pt-4 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-sm font-semibold text-[#211519]">{item.employer}</div>
                      <span className="text-xs font-medium text-[#9b1c31]">{item.location}</span>
                    </div>
                    <div className="text-xs text-[#685057] mt-0.5">{item.role}</div>
                    <p className="text-sm text-[#3f2e33] leading-relaxed mt-2">{item.summary}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 glass-panel rounded-2xl p-6 bg-gradient-to-br from-[#fef9ee]/90 via-white/95 to-[#fdf2f4]/90 flex flex-col">
              <div className="flex items-center gap-2 pb-3 border-b border-[#efe0cb]">
                <Wrench className="w-4 h-4 text-[#b45309]" />
                <h2 className="text-base font-semibold text-[#211519]">Knowledge & skills</h2>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#3c2b30]">
                {skillItems.map((skill, idx) => (
                  <div key={`${skill}-${idx}`} className="flex items-baseline gap-2">
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        idx % 3 === 0
                          ? 'text-[#9b1c31]'
                          : idx % 3 === 1
                            ? 'text-[#0f766e]'
                            : 'text-[#b45309]'
                      }`}
                    >
                      ·
                    </span>
                    <span className="truncate">{skill}</span>
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-5 border-t border-[#efe0cb]">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#b45309] mb-1">
                  Languages
                </div>
                <p className="text-sm font-medium text-[#211519]">{profile.languages}</p>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
