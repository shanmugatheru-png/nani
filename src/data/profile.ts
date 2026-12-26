import type { DocId, MasterProfile } from '../types';

export const DEFAULT_MASTER_PROFILE: MasterProfile = {
  fullName: 'Shanmuga Srinivas Theru',
  city: 'Ingolstadt, Germany',
  phone: '+49 176 75719808',
  email: 'Shanmuga.theru@gmail.com',
  linkedin: 'linkedin.com/in/theru-shanmuga-srinivas-538924161/',
  summary:
    'Materials and production engineer specializing in polymers, elastomers, composites, and plastics testing, product development, extrusion, and additive manufacturing. Combines hands-on laboratory and ANSYS FEA experience (cryo-compressed Type IV hydrogen storage) with technical material planning, AutoStore warehouse operations, and shift coordination for approximately 25 staff.',
  education: [
    {
      degree: 'M.Sc. Refining Polymers and Composites',
      institution: 'Hochschule Kaiserslautern, Germany',
      period: 'Present',
      details:
        'Project 1: Development of a multi-layer self-healing polymer matrix using Vascular Self-Healing Technology. Project 2: Comparative mechanical analysis of dual-extruded TPU and polycarbonate (PC) components.',
    },
    {
      degree: 'B.Tech. Mechanical Engineering',
      institution: 'Jawaharlal Nehru Technological University, India',
      period: '2015–2019',
      details:
        'Bachelor thesis: Kinematic design of a dual-nozzle FDM additive manufacturing system mounted on an industrial robot arm.',
    },
  ],
  scaPositions: [
    {
      title: 'Technical Material Planning & Warehouse Operations (Working Student)',
      period: 'Apr 2024–Present',
      details:
        'Operated AutoStore picking, packing, and internal material handling workflows. Planned and monitored daily warehouse activities to maintain timely material availability across operational priorities.',
    },
    {
      title: 'Engineering Material Planning & Operations – AutoStore (Working Student)',
      period: 'Apr 2024–Present',
      details:
        'Executed inbound and outbound material planning, system bookings, shipping schedules, and stock movements. Identified bottlenecks and process deviations while coordinating shifts for an operational team of approximately 25 staff.',
    },
  ],
  engineeringExperience: [
    {
      id: 'voith',
      employer: 'J.M. Voith Composites GmbH',
      location: 'Munich, Germany',
      role: 'Master Thesis — Thermoplastic & Composite Materials for Type IV Hydrogen Tanks',
      period: 'Aug 2023–Jan 2024',
      summary:
        'Validated PA6 liner compatibility with CFRP wraps for Type IV cryo-compressed hydrogen storage (CcH2) vessels under cyclic mechanical and compressive loads. Built nonlinear structural ANSYS FEA models simulating liner strain fields and thermal mismatch stresses across cryogenic cycles. Executed ISO 527 tensile, ISO 604 compression, 4-point bending, DSC, and TGA moisture characterization.',
    },
    {
      id: 'kit',
      employer: 'Karlsruhe Institute of Technology (KIT) / Voith HySTech',
      location: 'Karlsruhe, Germany',
      role: 'Cryogenic Material Testing Cooperation (Master Thesis Testing — Reference Letter Available)',
      period: 'Aug 2023–Jan 2024',
      summary:
        'Performed independent cryogenic research testing at KIT supporting the Type IV hydrogen tank Master Thesis. Executed thermal cycling between 77 K (LN2) and 293 K on loaded and unloaded PA6 specimens; quantified microcracking onset, embrittlement thresholds, and matrix degradation mechanisms to assess liner integrity.',
    },
    {
      id: 'raychem',
      employer: 'TE Connectivity GmbH (Raychem)',
      location: 'Munich, Germany',
      role: 'Co-op Intern — Thermoplastic & Elastomer Material/Product Development Engineer',
      period: 'Oct 2022–Jul 2023',
      summary:
        'Developed and characterized EPDM, PA6, and TPU for switchgear connections as well as heat-shrink and cold-shrink cable accessories. Performed mechanical, DSC/TGA, electrical, rheological, and 300-hour thermal endurance tests at 60–150 °C for product development and material substitution projects under tight deadlines.',
    },
    {
      id: 'profine',
      employer: 'Profine GmbH',
      location: 'Pirmasens, Germany',
      role: 'Quality Assurance Specialist (Part-Time)',
      period: 'Apr 2022–Feb 2023',
      summary:
        'Inspected extruded PVC window profiles against dimensional, quality, and surface standards. Detected visual defects and monitored extrusion process parameters to sustain stable production quality.',
    },
    {
      id: 'movelton',
      employer: 'Movelton Industries Pvt. Ltd.',
      location: 'Hyderabad, India',
      role: 'Material and Product Development Engineer',
      period: 'Nov 2019–Sep 2020',
      summary:
        'Evaluated and selected engineering materials alongside cross-functional product development teams. Created 3D CAD models in CATIA V5 and SolidWorks, completed additive manufacturing slicing and build preparation, and performed thermal and mechanical testing on printed prototypes.',
    },
  ],
  skills:
    'PA6 · EPDM · TPU · PC · PVC · CFRP · thermoplastics · elastomers · composites · vascular self-healing polymers · LN2 (77 K) & LHe cryogenic testing · permeation · Type IV cryo-compressed hydrogen storage (CcH2) · 300-hour thermal endurance (60–150 °C) · ISO 527 tensile · ISO 604 compression · 4-point bending · DSC · TGA · DMA · rheology · extrusion QA · ANSYS Workbench (nonlinear FEA) · SolidWorks · CATIA V5 · AutoCAD · PVC & dual extrusion · FDM additive manufacturing · additive manufacturing slicing · AutoStore · SWISSLOG · SAP MM · inbound/outbound material planning · shift coordination (~25 staff)',
  languages: 'English C1 · German A2 (learning B1) · Telugu – Native',
  notes:
    'Hochschule Kaiserslautern is strictly shown as "Present" only. SCA Logistics & Fulfillment GmbH started Apr 2024 (2 months after Jan 2024 Master Thesis) with non-overlapping bullet scopes. Master Thesis (Voith) and Cryogenic Testing (KIT — reference letter available) remain individual entries. Dates remain consistent across EN and DE documents.',
};

export const STARTER_DOCS: Record<DocId, string> = {
  deCV: `SHANMUGA SRINIVAS THERU
Ingolstadt, Deutschland | +49 176 75719808 | Shanmuga.theru@gmail.com
LinkedIn: linkedin.com/in/theru-shanmuga-srinivas-538924161/

KURZPROFIL
Material- und Produktionsingenieur mit fundierter Praxis in Polymer-, Elastomer- und Verbundwerkstoffen, Werkstoffprüfung, Produktentwicklung, Extrusion und additiver Fertigung. Verbindet Labor- und ANSYS-FEA-Erfahrung aus der Typ-IV-Wasserstoffspeicherentwicklung (kryogen) mit technischer Materialplanung, AutoStore-Lagerbetrieb und Schichtkoordination für rund 25 Mitarbeitende.

BERUFSERFAHRUNG

SCA Logistics & Fulfillment GmbH · Ingolstadt, Deutschland | Apr. 2024–heute
Technische Materialplanung und Lagerbetrieb (Werkstudent)
• Steuerung operativer AutoStore-Abläufe in Kommissionierung, Verpackung und internem Materialhandling.
• Tägliche Planung und Überwachung von Lageraktivitäten zur termingerechten Materialverfügbarkeit nach Betriebsprioritäten.

SCA Logistics & Fulfillment GmbH · Ingolstadt, Deutschland | Apr. 2024–heute
Materialplanung und Prozesskoordination – AutoStore (Werkstudent)
• Planung und Buchung von Wareneingängen, Warenausgängen, Versandprozessen und Bestandsbewegungen.
• Analyse von Materialflussengpässen und Prozessabweichungen sowie Schichtkoordination eines Teams von rund 25 Mitarbeitenden.

J.M. Voith Composites GmbH · München, Deutschland | Aug. 2023–Jan. 2024
Masterarbeit – Thermoplastische und Verbundwerkstoffe für Typ-IV-Wasserstofftanks
• Validierung der PA6-Liner-Kompatibilität mit CFRP-Umwicklungen für kryokomprimierte Typ-IV-Wasserstoffspeicher (CcH2) unter zyklischer Druck- und Mechanikbelastung.
• Aufbau nichtlinearer ANSYS-FE-Modelle zur Simulation von Liner-Dehnungen und thermischen Spannungen bei kryogenen Temperaturwechseln.
• Charakterisierung nach ISO 527 (Zug), ISO 604 (Druck), 4-Punkt-Biegung, DSC und TGA-Feuchteanalyse.

Karlsruher Institut für Technologie (KIT) / Voith HySTech · Karlsruhe, Deutschland | Aug. 2023–Jan. 2024
Kryogene Werkstoffprüfung (Eigenständige Testreihe zur Masterarbeit · Referenzschreiben vorhanden)
• Durchführung thermischer Wechselzyklen zwischen 77 K (LN2) und 293 K an belasteten und unbelasteten PA6-Prüfkörpern.
• Quantifizierung von Mikrorissbildung, Versprödungsgrenzen und Matrixabbau zur Bewertung der Liner-Integrität.

TE Connectivity GmbH (Raychem) · München, Deutschland | Okt. 2022–Juli 2023
Co-op-Praktikum – Werkstoff- und Produktentwicklung (Thermoplaste und Elastomere)
• Entwicklung und Charakterisierung von EPDM, PA6 und TPU für Schaltanlagen- und Kabelverbindungen sowie Wärme- und Kaltschrumpfkabelgarnituren.
• Mechanische, elektrische, rheologische und DSC/TGA-Prüfungen inklusive 300-stündiger Wärmealterung bei 60–150 °C.
• Unterstützung von Produktentwicklungs- und Werkstoffsubstitutionsprojekten im engen Terminrahmen.

Profine GmbH · Pirmasens, Deutschland | Apr. 2022–Feb. 2023
Qualitätssicherung – PVC-Profilextrusion (Teilzeit)
• Maß-, Oberflächen- und Sichtprüfung extrudierter PVC-Fensterprofile anhand definierter Qualitätsstandards.
• Überwachung relevanter Extrusionsprozessparameter zur Sicherung gleichbleibender Bauteilqualität.

Movelton Industries Pvt. Ltd. · Hyderabad, Indien | Nov. 2019–Sep. 2020
Material- und Produktentwicklungsingenieur
• Bewertung und Auswahl technischer Werkstoffe in interdisziplinären Produktentwicklungsprojekten.
• 3D-CAD-Konstruktion in CATIA V5 und SolidWorks, Slicing-Aufbereitung für additive Fertigung sowie thermische und mechanische Prüfung gedruckter Prototypen.

AUSBILDUNG

Hochschule Kaiserslautern · Deutschland | Present
M.Sc. Refining Polymers and Composites
• Projekt 1: Entwicklung einer mehrschichtigen selbstheilenden Polymermatrix mittels vaskulärer Selbstheilungstechnologie.
• Projekt 2: Vergleichende mechanische Analyse doppelt extrudierter TPU- und Polycarbonat-(PC)-Bauteile.

Jawaharlal Nehru Technological University · Indien | 2015–2019
B.Tech. Maschinenbau
• Bachelorarbeit: Kinematische Auslegung eines Zwei-Düsen-FDM-Additivfertigungssystems auf einem Industrieroboterarm.

FACHKENNTNISSE
Polymere und Verbundwerkstoffe: PA6, EPDM, TPU, PC, PVC, CFRP, Thermoplaste, Elastomere, selbstheilende Polymermatrizen.
Kryotechnik und Wasserstoff: Flüssigstickstoff (LN2, 77 K), Flüssighelium (LHe), Permeation, Typ-IV-CcH2-Speicher, 300-h-Wärmealterung (60–150 °C).
Prüf- und Analysemethoden: ISO 527 (Zug), ISO 604 (Druck), 4-Punkt-Biegung, DSC, TGA, DMA, Rheologie, Qualitätssicherung.
CAD und Simulation: ANSYS Workbench (nichtlineare FEA), SolidWorks, CATIA V5, AutoCAD.
Extrusion und Fertigung: PVC- und Doppelextrusion, FDM-Additivfertigung, Slicing-Aufbereitung, Zwei-Düsen-Roboterfertigung.
Materialplanung und Logistik: AutoStore, SWISSLOG, SAP MM, Wareneingangs-/Warenausgangsplanung, Bestandsführung, Materialflusssteuerung.
Arbeitsweise und Führung: Schichtkoordination (~25 Personen), interdisziplinäre Zusammenarbeit, strukturierte Problemlösung, zuverlässige Umsetzung.

SPRACHEN
Englisch C1 · Deutsch A2 (lernt B1) · Telugu – Muttersprache`,

  deCL: `ANSCHREIBEN

Bewerbung als [Stellenbezeichnung] – [Referenznummer]

Sehr geehrte Damen und Herren,

die ausgeschriebene Position als [Stellenbezeichnung] bei [Unternehmen] spricht mich besonders an, da sie fundierte Werkstoffkompetenz mit zuverlässiger Prozessumsetzung im industriellen Umfeld verbindet. Genau an dieser Schnittstelle habe ich in den vergangenen Jahren gearbeitet: Polymere, Elastomere und Verbundwerkstoffe unter realen Belastungen bewerten, Fertigungsparameter sorgfältig im Blick behalten und technische Abläufe strukturiert im interdisziplinären Team koordinieren.

Derzeit absolviere ich den Master „Refining Polymers and Composites“ an der Hochschule Kaiserslautern (Present), mit Projekten zu mehrschichtigen vaskulär selbstheilenden Polymermatrizen und der vergleichenden mechanischen Analyse doppelt extrudierter TPU- und Polycarbonat-Bauteile. Zwei Monate nach Abschluss meiner Masterarbeit startete ich im April 2024 als Werkstudent bei SCA Logistics & Fulfillment in Ingolstadt. Im AutoStore-Lagerbetrieb steuere ich Kommissionierung, Verpackung, Wareneingänge, Warenausgänge, Buchungen, Versandprozesse und Materialflüsse, erkenne Engpässe frühzeitig und koordiniere im Schichtbetrieb ein Team von rund 25 Mitarbeitenden. Dadurch verbinde ich ingenieurwissenschaftliches Verständnis mit belastbarer Umsetzungsstärke im Tagesgeschäft.

Fachlich bringe ich aus meiner Masterarbeit bei J.M. Voith Composites sowie einer eigenständigen kryogenen Versuchsreihe am KIT (Referenzschreiben vorhanden) fundierte Erfahrung mit PA6-Linern, CFRP-Umwicklungen für kryokomprimierte Typ-IV-Wasserstoffspeicher, nichtlinearer ANSYS-Simulation und thermischen Wechselzyklen zwischen 77 K (LN2) und 293 K mit; dabei analysierte ich Mikrorissbildung, Versprödungsgrenzen und Matrixabbau unter mechanischer Belastung. Bei TE Connectivity (Raychem) entwickelte und testete ich EPDM, PA6 und TPU für Schaltanlagenverbindungen sowie Wärme- und Kaltschrumpfkabelgarnituren nach ISO 527, ISO 604, 4-Punkt-Biegung, DSC, TGA, DMA, Rheologie und 300-stündiger Wärmealterung bei 60–150 °C im Rahmen von Werkstoffsubstitutionsprojekten. Praktische Erfahrung in der Maß- und Sichtprüfung von PVC-Extrusionsprofilen bei Profine GmbH sowie in der CAD-Konstruktion, Slicing-Aufbereitung und Prototypenprüfung bei Movelton Industries (CATIA V5, SolidWorks) ergänzt meinen Blick für [Schwerpunkt aus der Stellenbeschreibung]. Meine Bachelorarbeit im Maschinenbau widmete sich zudem der kinematischen Auslegung eines Zwei-Düsen-FDM-Systems auf einem Industrieroboterarm.

Zuverlässigkeit, saubere Dokumentation und offene Zusammenarbeit zeichnen meine Arbeitsweise aus. Neben fließendem Englisch (C1) und Muttersprache Telugu baue ich mein Deutsch (A2, lerne B1) aktiv aus. Ich bin umzugsbereit und ab [frühester Eintrittstermin] verfügbar. Über eine Einladung zu einem persönlichen Gespräch über Ihren Bedarf bei [Unternehmen] freue ich mich sehr.

Mit freundlichen Grüßen

Shanmuga Srinivas Theru`,

  enCV: `SHANMUGA SRINIVAS THERU
Ingolstadt, Germany | +49 176 75719808 | Shanmuga.theru@gmail.com
LinkedIn: linkedin.com/in/theru-shanmuga-srinivas-538924161/

PROFESSIONAL PROFILE
Materials and production engineer with hands-on experience in polymers, elastomers, composites, material testing, product development, extrusion, and additive manufacturing. Combines laboratory and ANSYS FEA expertise in cryogenic Type IV hydrogen storage with technical material planning, AutoStore warehouse operations, and shift coordination for approximately 25 staff.

PROFESSIONAL EXPERIENCE

SCA Logistics & Fulfillment GmbH · Ingolstadt, Germany | Apr 2024–Present
Technical Material Planning & Warehouse Operations (Working Student)
• Operated AutoStore picking, packing, and internal material handling workflows.
• Planned and monitored daily warehouse activities to maintain timely material availability across operational priorities.

SCA Logistics & Fulfillment GmbH · Ingolstadt, Germany | Apr 2024–Present
Engineering Material Planning & Operations – AutoStore (Working Student)
• Executed inbound and outbound material planning, system bookings, shipping schedules, and stock movements.
• Identified bottlenecks and process deviations while coordinating shifts for an operational team of approximately 25 staff.

J.M. Voith Composites GmbH · Munich, Germany | Aug 2023–Jan 2024
Master Thesis — Thermoplastic & Composite Materials for Type IV Hydrogen Tanks
• Validated PA6 liner compatibility with CFRP wraps for Type IV cryo-compressed hydrogen storage (CcH2) vessels under cyclic mechanical and compressive loads.
• Built nonlinear structural ANSYS FEA models simulating liner strain fields and thermal mismatch stresses across cryogenic cycles.
• Executed ISO 527 tensile, ISO 604 compression, 4-point bending, DSC, and TGA moisture characterization.

Karlsruhe Institute of Technology (KIT) / Voith HySTech · Karlsruhe, Germany | Aug 2023–Jan 2024
Cryogenic Material Testing Cooperation (Master Thesis Testing — Reference Letter Available)
• Conducted independent thermal cycling protocols between 77 K (LN2) and 293 K on loaded and unloaded PA6 specimens.
• Quantified microcracking onset, embrittlement thresholds, and matrix degradation mechanisms to assess hydrogen liner integrity.

TE Connectivity GmbH (Raychem) · Munich, Germany | Oct 2022–Jul 2023
Co-op Intern — Thermoplastic & Elastomer Material/Product Development Engineer
• Developed and characterized EPDM, PA6, and TPU for switchgear connections as well as heat-shrink and cold-shrink cable accessories.
• Performed mechanical, electrical, rheological, DSC/TGA, and 300-hour thermal endurance tests at 60–150 °C.
• Supported product development and material substitution projects with engineering teams under tight deadlines.

Profine GmbH · Pirmasens, Germany | Apr 2022–Feb 2023
Quality Assurance Specialist (Part-Time)
• Inspected extruded PVC window profiles against dimensional, quality, and surface standards.
• Identified visual defects and monitored extrusion process parameters to sustain stable output quality.

Movelton Industries Pvt. Ltd. · Hyderabad, India | Nov 2019–Sep 2020
Material and Product Development Engineer
• Evaluated and selected engineering materials alongside cross-functional product development teams.
• Created 3D CAD models in CATIA V5 and SolidWorks, completed additive manufacturing slicing and build preparation, and performed thermal and mechanical testing on printed prototypes.

EDUCATION

Hochschule Kaiserslautern · Germany | Present
M.Sc. Refining Polymers and Composites
• Project 1: Development of a multi-layer self-healing polymer matrix using Vascular Self-Healing Technology.
• Project 2: Comparative mechanical analysis of dual-extruded TPU and polycarbonate (PC) components.

Jawaharlal Nehru Technological University · India | 2015–2019
B.Tech. Mechanical Engineering
• Bachelor thesis: Kinematic design of a dual-nozzle FDM additive manufacturing system mounted on an industrial robot arm.

KNOWLEDGE & SKILLS
Polymers & Composites: PA6, EPDM, TPU, PC, PVC, CFRP, thermoplastics, elastomers, self-healing polymer matrices.
Cryogenics & Hydrogen: Liquid Nitrogen (LN2, 77 K), Liquid Helium (LHe), permeation, Type IV CcH2 tanks, 300-hour thermal endurance (60–150 °C).
Testing Methods: ISO 527 tensile, ISO 604 compression, 4-point bending, DSC, TGA, DMA, rheology, extrusion QA.
CAD & Simulation: ANSYS Workbench (nonlinear FEA), SolidWorks, CATIA V5, AutoCAD.
Extrusion & Manufacturing: PVC & dual extrusion, FDM additive manufacturing, additive manufacturing slicing, dual-nozzle robotic printing.
Material Planning & Logistics: AutoStore, SWISSLOG, SAP MM, inbound/outbound planning, stock movements, material flow management.
Leadership & Working Style: Shift coordination (~25 staff), cross-functional collaboration, structured problem-solving, reliable execution.

LANGUAGES
English C1 · German A2 (learning B1) · Telugu – Native`,

  enCL: `COVER LETTER

Application for [Job Title] – [Reference Number]

Dear Hiring Manager,

Your posting for the [Job Title] position at [Company Name] stood out because it brings together hands-on materials engineering, dependable testing, and practical execution inside an industrial team. That balance reflects how I have built my experience over the past several years: testing how polymers, elastomers, and composites behave under real load while keeping workflows, schedules, and communication running smoothly.

I am currently completing my M.Sc. in Refining Polymers and Composites at Hochschule Kaiserslautern (Present), where my projects focus on vascular self-healing polymer matrices and dual-extruded TPU and polycarbonate parts. After finishing my master's thesis in January 2024 and taking a two-month break, I joined SCA Logistics & Fulfillment in Ingolstadt in April 2024 as a working student. Managing inbound and outbound material planning, bookings, stock movements, and shift coordination for roughly 25 colleagues in an AutoStore environment has strengthened my reliability and composure under tight daily schedules.

Technically, my master's thesis at J.M. Voith Composites—paired with an independent cryogenic test cooperation at Karlsruhe Institute of Technology (KIT, reference letter available)—examined PA6 liner compatibility with CFRP wraps for cryo-compressed Type IV hydrogen tanks using nonlinear ANSYS FEA and thermal cycling from 77 K to 293 K. At TE Connectivity (Raychem), I developed and characterized EPDM, PA6, and TPU for switchgear connections as well as heat-shrink and cold-shrink cable accessories, running ISO 527 tensile, ISO 604 compression, 4-point bending, DSC, TGA, rheology, and 300-hour thermal endurance tests at 60–150 °C for material substitution projects. Earlier work in PVC extrusion quality assurance at Profine GmbH and CAD/additive manufacturing development at Movelton Industries (CATIA V5, SolidWorks) rounds out my production perspective.

I am practical, thorough, and comfortable taking ownership across lab, planning, and shop-floor interfaces. I speak fluent English (C1), am actively improving my German (A2, learning B1) alongside native Telugu, am willing to relocate, and can start from [Earliest Start Date]. I would welcome the opportunity to discuss how I can contribute to your team at [Company Name].

Sincerely,

Shanmuga Srinivas Theru`,
};
