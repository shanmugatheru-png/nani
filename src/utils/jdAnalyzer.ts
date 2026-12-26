import type { JobData, MasterProfile } from '../types';

export interface JdCategoryResult {
  id: string;
  label: string;
  weight: number;
  matched: string[];
  missing: string[];
  score: number;
}

export interface JdRecommendation {
  title: string;
  detail: string;
  priority: 'high' | 'medium' | 'low';
}

export interface JdAnalysisResult {
  overallScore: number;
  scoreLabel: 'Strong Match' | 'Good Match' | 'Moderate Match' | 'Low Match';
  detectedLanguage: 'de' | 'en' | 'mixed';
  roleFamily: string;
  seniority: string;
  recommendedTemplateId: 'de-standard' | 'modern-eu' | 'ats-eng' | 'tech-eng' | 'exec-modern';
  recommendedTemplateName: string;
  recommendedTemplateReason: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  categories: JdCategoryResult[];
  relevantExperiences: Array<{ employer: string; period: string; reason: string }>;
  optimizations: JdRecommendation[];
  jdWordCount: number;
}

interface SkillTerm {
  label: string;
  patterns: RegExp[];
}

interface CategoryDef {
  id: string;
  label: string;
  weight: number;
  terms: SkillTerm[];
}

const TAXONOMY: CategoryDef[] = [
  {
    id: 'materials',
    label: 'Polymers, Elastomers & Composites',
    weight: 30,
    terms: [
      { label: 'PA6 / Polyamide', patterns: [/\bpa6\b/i, /\bpolyamid(?:e)?\b/i, /\bnylon\b/i] },
      { label: 'EPDM', patterns: [/\bepdm\b/i] },
      { label: 'TPU', patterns: [/\btpu\b/i, /\bthermoplastic polyurethane\b/i] },
      { label: 'PC / Polycarbonate', patterns: [/\bpolycarbonat(?:e)?\b/i, /\bpc\b/i] },
      { label: 'PVC', patterns: [/\bpvc\b/i] },
      { label: 'CFRP / Composites', patterns: [/\bcfrp\b/i, /\bcomposite(?:s)?\b/i, /\bverbundwerkstoff(?:e|en)?\b/i, /\bcfk\b/i, /\bgfk\b/i] },
      { label: 'Polymers / Plastics', patterns: [/\bpolymer(?:e|s|ic)?\b/i, /\bkunststoff(?:e|technik|en)?\b/i, /\bplastic(?:s)?\b/i, /\bthermoplast(?:ic|ics|e|en)?\b/i] },
      { label: 'Elastomers / Rubber', patterns: [/\belastomer(?:e|s|ic)?\b/i, /\brubber\b/i, /\bkautschuk\b/i, /\bgummi\b/i] },
      { label: 'Self-healing materials', patterns: [/\bself[- ]healing\b/i, /\bselbstheilend/i] },
      { label: 'Hydrogen / Type IV storage', patterns: [/\bhydrogen\b/i, /\bwasserstoff\b/i, /\bcch2\b/i, /\btype\s*iv\b/i, /\btyp[- ]?iv\b/i, /\bliner\b/i] },
      { label: 'PE / PP / ABS / PEEK', patterns: [/\bpeek\b/i, /\bptfe\b/i, /\babs\b/i, /\bpolyethylen(?:e)?\b/i, /\bpolypropylen(?:e)?\b/i, /\bsilicone?\b/i, /\bsilikon\b/i] },
      { label: 'Adhesives / Coatings', patterns: [/\badhesive(?:s)?\b/i, /\bklebstoff/i, /\bcoating(?:s)?\b/i, /\bbeschichtung/i] },
    ],
  },
  {
    id: 'testing',
    label: 'Testing, Standards & Analysis',
    weight: 25,
    terms: [
      { label: 'ISO 527 (Tensile)', patterns: [/\biso\s*527\b/i, /\btensile\b/i, /\bzugversuch\b/i, /\bzugprüfung\b/i] },
      { label: 'ISO 604 (Compression)', patterns: [/\biso\s*604\b/i, /\bcompression\b/i, /\bdruckprüfung\b/i, /\bdruckversuch\b/i] },
      { label: '4-Point Bending', patterns: [/\b4[- ]point\b/i, /\bbending\b/i, /\bbiegeprüfung\b/i, /\bvierpunkt\b/i] },
      { label: 'DSC', patterns: [/\bdsc\b/i, /\bdifferential scanning\b/i] },
      { label: 'TGA', patterns: [/\btga\b/i, /\bthermogravimetr/i] },
      { label: 'DMA', patterns: [/\bdma\b/i, /\bdynamic mechanical\b/i] },
      { label: 'Rheology', patterns: [/\brheolog/i] },
      { label: 'Cryogenic / Thermal Cycling', patterns: [/\bcryogen/i, /\bkryogen/i, /\bln2\b/i, /\blhe\b/i, /\b77\s*k\b/i, /\bthermal cycl/i, /\btemperaturwechsel/i] },
      { label: 'Thermal Aging / Endurance', patterns: [/\bthermal endurance\b/i, /\bthermal aging\b/i, /\bwärmealterung\b/i, /\balterungsprüfung\b/i, /\bpermeation\b/i] },
      { label: 'Material Characterization / Lab', patterns: [/\bcharacteriz/i, /\bcharakterisier/i, /\bmaterial(?:s)? test/i, /\bwerkstoffprüf/i, /\blabor(?:atory|technik)?\b/i, /\btesting\b/i, /\bprüfung\b/i] },
      { label: 'DIN / ASTM / ISO Standards', patterns: [/\bdin\b/i, /\bastm\b/i, /\biso\s*9001\b/i, /\biatf\s*16949\b/i, /\bfmea\b/i, /\b8d\b/i, /\bapqp\b/i, /\bppap\b/i] },
      { label: 'Microscopy / SEM / CT', patterns: [/\bsem\b/i, /\brem\b/i, /\bmicroscop/i, /\bmikroskop/i, /\bftir\b/i, /\bct[- ]scan/i] },
    ],
  },
  {
    id: 'manufacturing',
    label: 'Manufacturing, R&D & Quality',
    weight: 20,
    terms: [
      { label: 'Extrusion', patterns: [/\bextrusion\b/i, /\bextrudier/i, /\bdual[- ]extrusion\b/i, /\bdoppelextrusion\b/i, /\bprofile\b/i] },
      { label: 'Additive Manufacturing / 3D Printing', patterns: [/\badditive manufacturing\b/i, /\badditive fertigung\b/i, /\bfdm\b/i, /\b3d[- ]print/i, /\b3d[- ]druck/i, /\bslicing\b/i] },
      { label: 'Product Development / R&D', patterns: [/\bproduct development\b/i, /\bproduktentwicklung\b/i, /\br&d\b/i, /\bforschung\b/i, /\bprototyp/i, /\bdevelopment engineer/i, /\bentwicklungsingenieur/i] },
      { label: 'Material Substitution / Selection', patterns: [/\bmaterial selection\b/i, /\bmaterial substitution\b/i, /\bwerkstoffauswahl\b/i, /\bwerkstoffsubstitution\b/i, /\bmaterial exchange\b/i] },
      { label: 'Quality Assurance / Inspection', patterns: [/\bquality assurance\b/i, /\bqualitätssicherung\b/i, /\bquality control\b/i, /\bqualitätskontrolle\b/i, /\binspection\b/i, /\bdefect\b/i, /\bsichtprüfung\b/i] },
      { label: 'Cable / Electrical Switchgear', patterns: [/\bswitchgear\b/i, /\bschaltanlage/i, /\bheat[- ]shrink\b/i, /\bcold[- ]shrink\b/i, /\bkabelgarnitur/i, /\bwire\b/i, /\bcable\b/i, /\bkabel\b/i, /\binsulation\b/i, /\bisolier/i] },
      { label: 'Injection Molding', patterns: [/\binjection mold/i, /\bspritzguss\b/i, /\bspritzgieß/i] },
      { label: 'Process Optimization / Lean', patterns: [/\bprocess optimization\b/i, /\bprozessoptimierung\b/i, /\bprocess engineer/i, /\bprozessingenieur/i, /\blean\b/i, /\bsix sigma\b/i, /\bkaizen\b/i, /\bmanufacturing\b/i, /\bfertigung\b/i, /\bproduktion\b/i] },
    ],
  },
  {
    id: 'software',
    label: 'Simulation, CAD & ERP Systems',
    weight: 15,
    terms: [
      { label: 'ANSYS / FEA', patterns: [/\bansys\b/i, /\bfea\b/i, /\bfem\b/i, /\bfinite element/i, /\bsimulation\b/i] },
      { label: 'SolidWorks', patterns: [/\bsolidworks\b/i] },
      { label: 'CATIA V5', patterns: [/\bcatia\b/i] },
      { label: 'AutoCAD', patterns: [/\bautocad\b/i] },
      { label: 'CAD / 3D Modelling', patterns: [/\bcad\b/i, /\b3d[- ]modell/i, /\bkonstruktion\b/i] },
      { label: 'SAP MM', patterns: [/\bsap\b/i, /\bsap mm\b/i] },
      { label: 'AutoStore / SWISSLOG', patterns: [/\bautostore\b/i, /\bswisslog\b/i, /\bwms\b/i] },
      { label: 'Python / MATLAB / Minitab', patterns: [/\bpython\b/i, /\bmatlab\b/i, /\bminitab\b/i, /\ba[bp]aqus\b/i, /\bcreo\b/i, /\bsiemens nx\b/i, /\bnx\b/i] },
      { label: 'MS Office / Excel', patterns: [/\bexcel\b/i, /\bms office\b/i, /\bmicrosoft office\b/i, /\bpower bi\b/i] },
    ],
  },
  {
    id: 'operations',
    label: 'Planning, Logistics & Leadership',
    weight: 10,
    terms: [
      { label: 'Material Planning', patterns: [/\bmaterial planning\b/i, /\bmaterialplanung\b/i, /\bdisposition\b/i, /\binbound\b/i, /\boutbound\b/i] },
      { label: 'Warehouse / Logistics', patterns: [/\bwarehouse\b/i, /\blager\b/i, /\blogistic(?:s)?\b/i, /\blogistik\b/i, /\bsupply chain\b/i, /\bmaterial flow\b/i, /\bmaterialfluss\b/i] },
      { label: 'Team / Shift Coordination', patterns: [/\bteam coordination\b/i, /\bschicht\b/i, /\bshift\b/i, /\bführung\b/i, /\bleadership\b/i, /\bcoordinate\b/i, /\bkoordination\b/i, /\bteamlead\b/i, /\bteamleitung\b/i] },
      { label: 'Project Management', patterns: [/\bproject management\b/i, /\bprojektmanagement\b/i, /\bcross[- ]functional\b/i, /\binterdisziplinär\b/i] },
      { label: 'English (Fluent / C1)', patterns: [/\benglish\b/i, /\benglisch\b/i] },
      { label: 'German Language', patterns: [/\bgerman\b/i, /\bdeutsch\b/i, /\bb1\b/i, /\bb2\b/i, /\bc1\b/i] },
    ],
  },
];

function detectLanguage(text: string): 'de' | 'en' | 'mixed' {
  const deHits = (text.match(/\b(und|oder|mit|für|wir|suchen|ihre|aufgaben|profil|bereich|erfahrung|deutschland|kenntnisse|bewerbung|stelle|abgeschlossen)\b/gi) || []).length;
  const enHits = (text.match(/\b(and|with|for|you|your|we|are|role|experience|responsibilities|requirements|skills|engineering|position|team|apply)\b/gi) || []).length;
  if (deHits >= 4 && enHits >= 4) return 'mixed';
  return deHits > enHits ? 'de' : 'en';
}

function detectRoleFamily(text: string): string {
  if (/polymer|elastomer|kunststoff|composite|werkstoff|materials?\s+engineer/i.test(text)) {
    return 'Polymer / Materials Engineering';
  }
  if (/quality|qualität|iso\s*9001|iatf|inspection|prüf/i.test(text)) {
    return 'Quality Assurance & Testing';
  }
  if (/supply chain|logistics|logistik|warehouse|lager|materialplanung|material planning|disposition/i.test(text)) {
    return 'Material Planning & Operations';
  }
  if (/r&d|research|forschung|product development|produktentwicklung/i.test(text)) {
    return 'R&D / Product Development';
  }
  if (/process|prozess|production|produktion|manufacturing|fertigung|extrusion/i.test(text)) {
    return 'Process & Manufacturing Engineering';
  }
  return 'Industrial / Mechanical Engineering';
}

function detectSeniority(text: string): string {
  if (/\b(senior|lead|principal|head of|leiter|teamleiter|abteilungsleiter|5\+\s*years|7\+\s*years)\b/i.test(text)) {
    return 'Senior / Lead';
  }
  if (/\b(working student|werkstudent|intern|praktikum|thesis|masterarbeit|bachelorarbeit)\b/i.test(text)) {
    return 'Working Student / Thesis / Entry';
  }
  if (/\b(junior|graduate|absolvent|berufseinsteiger|0[-–]2\s*years|entry[- ]level)\b/i.test(text)) {
    return 'Junior / Graduate';
  }
  return 'Mid-Level / Experienced Engineer';
}

export function buildProfileSearchText(profile: MasterProfile): string {
  const parts = [
    profile.summary,
    profile.skills,
    profile.languages,
    ...profile.education.map((e) => `${e.degree} ${e.institution} ${e.details}`),
    ...profile.scaPositions.map((p) => `${p.title} ${p.details}`),
    ...profile.engineeringExperience.map((e) => `${e.employer} ${e.role} ${e.summary}`),
  ];
  return parts.join(' ');
}

export function analyzeJobDescription(
  job: JobData,
  profile: MasterProfile
): JdAnalysisResult | null {
  const jdText = `${job.role} ${job.company} ${job.location} ${job.description}`.trim();
  const jdWordCount = jdText ? jdText.split(/\s+/).length : 0;
  if (job.description.trim().length < 25) {
    return null;
  }

  const profileText = buildProfileSearchText(profile);
  const detectedLanguage = detectLanguage(jdText);
  const roleFamily = detectRoleFamily(jdText);
  const seniority = detectSeniority(jdText);

  const categories: JdCategoryResult[] = [];
  const allMatched: string[] = [];
  const allMissing: string[] = [];
  let weightedSum = 0;
  let totalActiveWeight = 0;

  for (const cat of TAXONOMY) {
    const matched: string[] = [];
    const missing: string[] = [];

    for (const term of cat.terms) {
      const inJd = term.patterns.some((rx) => rx.test(jdText));
      if (!inJd) continue;
      const inProfile = term.patterns.some((rx) => rx.test(profileText));
      if (inProfile) {
        matched.push(term.label);
        allMatched.push(term.label);
      } else {
        missing.push(term.label);
        allMissing.push(term.label);
      }
    }

    const total = matched.length + missing.length;
    const score = total > 0 ? Math.round((matched.length / total) * 100) : 0;
    if (total > 0) {
      weightedSum += score * cat.weight;
      totalActiveWeight += cat.weight;
    }

    categories.push({
      id: cat.id,
      label: cat.label,
      weight: cat.weight,
      matched,
      missing,
      score,
    });
  }

  // Fallback baseline score if JD uses uncommon wording
  const overallScore =
    totalActiveWeight > 0 ? Math.round(weightedSum / totalActiveWeight) : 58;

  const scoreLabel: JdAnalysisResult['scoreLabel'] =
    overallScore >= 80
      ? 'Strong Match'
      : overallScore >= 62
        ? 'Good Match'
        : overallScore >= 42
          ? 'Moderate Match'
          : 'Low Match';

  // Pick best template from the 5 German & European engineering resume templates
  let recommendedTemplateId: JdAnalysisResult['recommendedTemplateId'] = 'de-standard';
  let recommendedTemplateName = 'German Standard Lebenslauf';
  let recommendedTemplateReason =
    'Traditional German tabular format ideal for Mittelstand and established industrial employers.';

  if (seniority === 'Senior / Lead') {
    recommendedTemplateId = 'exec-modern';
    recommendedTemplateName = 'Modern Executive Resume';
    recommendedTemplateReason =
      'Minimal serif editorial hierarchy tailored for senior, lead, and project ownership engineering roles.';
  } else if (roleFamily === 'Polymer / Materials Engineering' || roleFamily === 'R&D / Product Development') {
    recommendedTemplateId = 'tech-eng';
    recommendedTemplateName = 'Technical Engineering Resume';
    recommendedTemplateReason =
      'Brings polymers, elastomers, composites, ISO testing, simulation, and engineering software into an upfront matrix.';
  } else if (/workday|taleo|successfactors|personio|smartrecruiters|online portal|ats/i.test(jdText)) {
    recommendedTemplateId = 'ats-eng';
    recommendedTemplateName = 'ATS-Optimized Engineering';
    recommendedTemplateReason =
      'Strict single-column plain structure designed for maximum accuracy inside automated applicant tracking systems.';
  } else if (detectedLanguage === 'en' || /international|global|multinational|europe|english/i.test(jdText)) {
    recommendedTemplateId = 'modern-eu';
    recommendedTemplateName = 'Modern European CV';
    recommendedTemplateReason =
      'Balanced 2-column European design well suited for international and multinational engineering teams.';
  } else if (detectedLanguage === 'de') {
    recommendedTemplateId = 'de-standard';
    recommendedTemplateName = 'German Standard Lebenslauf';
    recommendedTemplateReason =
      'Classic DIN-aligned German layout preferred by German HR teams, Mittelstand firms, and industrial manufacturers.';
  }

  // Rank candidate's genuine experiences by relevance to this JD
  const relevantExperiences: JdAnalysisResult['relevantExperiences'] = [];
  if (/hydrogen|wasserstoff|type iv|cch2|cfrp|pa6|ansys|fea|cryogen|kryogen|77\s*k|iso\s*527|iso\s*604|dsc|tga/i.test(jdText)) {
    relevantExperiences.push({
      employer: 'J.M. Voith Composites GmbH & KIT',
      period: 'Aug 2023–Jan 2024',
      reason: 'Lead with PA6/CFRP Type IV hydrogen storage, nonlinear ANSYS FEA, ISO 527/604, DSC/TGA, and 77 K cryogenic testing (KIT reference available).',
    });
  }
  if (/epdm|tpu|elastomer|rubber|cable|kabel|switchgear|schalt|heat[- ]shrink|cold[- ]shrink|rheolog|thermal|substitution|austausch/i.test(jdText)) {
    relevantExperiences.push({
      employer: 'TE Connectivity GmbH (Raychem)',
      period: 'Oct 2022–Jul 2023',
      reason: 'Highlight EPDM, PA6, and TPU characterization, 300-h thermal endurance (60–150 °C), and material substitution projects.',
    });
  }
  if (/extrusion|pvc|profile|quality|qualität|inspection|prüf|defect/i.test(jdText)) {
    relevantExperiences.push({
      employer: 'Profine GmbH',
      period: 'Apr 2022–Feb 2023',
      reason: 'Emphasize dimensional/surface inspection and extrusion process parameter monitoring for PVC window profiles.',
    });
  }
  if (/catia|solidworks|cad|3d|additive|fdm|prototyp|slicing|design|konstruktion/i.test(jdText)) {
    relevantExperiences.push({
      employer: 'Movelton Industries Pvt. Ltd.',
      period: 'Nov 2019–Sep 2020',
      reason: 'Spotlight material selection, CATIA V5 & SolidWorks modelling, additive manufacturing slicing, and prototype testing.',
    });
  }
  if (/autostore|swisslog|sap|warehouse|lager|logistic|logistik|planning|planung|shift|schicht|team|25|operations/i.test(jdText)) {
    relevantExperiences.push({
      employer: 'SCA Logistics & Fulfillment GmbH',
      period: 'Apr 2024–Present',
      reason: 'Feature AutoStore operations, inbound/outbound material planning, bottleneck analysis, and ~25-person shift coordination.',
    });
  }
  if (relevantExperiences.length === 0) {
    relevantExperiences.push(
      {
        employer: 'J.M. Voith Composites GmbH & KIT',
        period: 'Aug 2023–Jan 2024',
        reason: 'Core German engineering thesis demonstrating ANSYS FEA, ISO testing, and reference-backed cryogenic research.',
      },
      {
        employer: 'TE Connectivity GmbH (Raychem)',
        period: 'Oct 2022–Jul 2023',
        reason: 'Strong industrial R&D experience with thermoplastics, elastomers, testing, and tight project timelines.',
      }
    );
  }

  // Actionable optimization checklist (strictly honest — never invent skills!)
  const optimizations: JdRecommendation[] = [];

  optimizations.push({
    title: `Use the ${recommendedTemplateName} template`,
    detail: recommendedTemplateReason,
    priority: 'high',
  });

  if (allMatched.length > 0) {
    optimizations.push({
      title: `Weave ${Math.min(allMatched.length, 8)} matched keywords naturally`,
      detail: `Prioritize exact JD wording for verified skills: ${allMatched.slice(0, 8).join(', ')}.`,
      priority: 'high',
    });
  }

  if (allMissing.length > 0) {
    optimizations.push({
      title: `Address ${allMissing.length} keyword gap(s) honestly`,
      detail: `Not found on your master CV: ${allMissing.slice(0, 6).join(', ')}. Do NOT invent them—frame related polymer/testing experience or note willingness to ramp up in the cover letter.`,
      priority: 'medium',
    });
  }

  if (detectedLanguage === 'de' || /german|deutsch|b2|c1/i.test(jdText)) {
    optimizations.push({
      title: 'Position German language level transparently',
      detail: 'Generate the German (DE) package, state English C1 and German A2 (actively learning B1), and emphasize hands-on industrial work completed in Germany.',
      priority: 'high',
    });
  } else {
    optimizations.push({
      title: 'Lead with the English (EN) package',
      detail: 'This listing favors English. Highlight English C1, international collaboration, and German A2 (learning B1) as an added bonus.',
      priority: 'medium',
    });
  }

  optimizations.push({
    title: 'Keep cover letter strictly 320–350 words',
    detail: 'Target a concise, human-written letter naming the company, role, 2–3 matching technical achievements, availability, and willingness to relocate.',
    priority: 'low',
  });

  return {
    overallScore,
    scoreLabel,
    detectedLanguage,
    roleFamily,
    seniority,
    recommendedTemplateId,
    recommendedTemplateName,
    recommendedTemplateReason,
    matchedKeywords: allMatched,
    missingKeywords: allMissing,
    categories: categories.filter((c) => c.matched.length > 0 || c.missing.length > 0),
    relevantExperiences,
    optimizations,
    jdWordCount,
  };
}
