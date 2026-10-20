// ─── JEE Focused Exam Configurations ─────────────────────────────────────────
export const EXAMS_CONFIG = {
  jee_main: {
    id: 'jee_main',
    name: 'JEE Main',
    shortName: 'JEE Main',
    tagline: 'Engineering (NTA - NITs, IIITs, GFTIs)',
    icon: '🎯',
    targetDate: '2026-01-20',
    color: '#0d9488',
    subjects: ['Physics', 'Chemistry', 'Mathematics']
  },
  jee_adv: {
    id: 'jee_adv',
    name: 'JEE Advanced',
    shortName: 'JEE Adv',
    tagline: 'IIT Entrance (23 Indian Institutes of Technology)',
    icon: '⚛️',
    targetDate: '2026-05-24',
    color: '#06b6d4',
    subjects: ['Physics', 'Chemistry', 'Mathematics']
  }
};

// ─── Complete Subject & Chapter Database ──────────────────────────────────────
export const EXAM_SYLLABUS = {
  // 1. JEE Main Syllabus
  jee_main: {
    Physics: [
      "Units and Measurement", "Motion in a Straight Line", "Motion in a Plane",
      "Laws of Motion", "Work, Energy and Power", "System of Particles & Rotational Motion",
      "Gravitation", "Mechanical Properties of Solids", "Mechanical Properties of Fluids",
      "Thermal Properties of Matter", "Thermodynamics", "Kinetic Theory of Gases",
      "Oscillations & Waves", "Electrostatics & Capacitance", "Current Electricity",
      "Magnetic Effects of Current & Magnetism", "Electromagnetic Induction & AC",
      "Electromagnetic Waves", "Ray Optics & Optical Instruments", "Wave Optics",
      "Dual Nature of Radiation & Matter", "Atoms & Nuclei", "Semiconductor Electronics"
    ],
    Chemistry: [
      "Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements & Periodicity",
      "Chemical Bonding & Molecular Structure", "Chemical Thermodynamics", "Equilibrium (Physical & Ionic)",
      "Redox Reactions", "Solutions", "Electrochemistry", "Chemical Kinetics",
      "The d- and f-Block Elements", "Coordination Compounds", "Haloalkanes and Haloarenes",
      "Alcohols, Phenols and Ethers", "Aldehydes, Ketones & Carboxylic Acids", "Amines", "Biomolecules"
    ],
    Mathematics: [
      "Sets, Relations and Functions", "Complex Numbers & Quadratic Equations", "Matrices and Determinants",
      "Permutations and Combinations", "Binomial Theorem", "Sequence and Series",
      "Limits, Continuity and Differentiability", "Application of Derivatives", "Integrals (Definite & Indefinite)",
      "Differential Equations", "Coordinate Geometry (Straight Lines & Conic Sections)",
      "Three Dimensional Geometry", "Vector Algebra", "Statistics & Probability", "Trigonometric Functions"
    ]
  },

  // 2. JEE Advanced (Deeper Mechanics & Modern Topics)
  jee_adv: {
    Physics: [
      "Rotational Dynamics & Angular Momentum", "Fluid Dynamics & Viscosity", "Wave Optics & Interference",
      "Thermodynamics & Heat Engines", "Electromagnetic Induction & LR/RC/LC Circuits",
      "Rigid Body Dynamics", "Modern Physics & Nuclear Physics", "Capacitance with Dielectrics",
      "Geometrical Optics & Prism Dispersion", "SHM & Damped Oscillations"
    ],
    Chemistry: [
      "Thermodynamics & Entropy Calculations", "Coordination Chemistry & Crystal Field Theory",
      "Organic Reaction Mechanisms (SN1, SN2, E1, E2)", "Aldol, Cannizzaro & Name Reactions",
      "Electrochemistry & Nernst Equation", "Qualitative Salt Analysis", "Ionic Equilibrium & Buffer Solutions"
    ],
    Mathematics: [
      "Definite Integration & Area Under Curves", "Differential Equations (Homogeneous & Linear)",
      "Vectors and 3D Geometry (Planes & Shortest Distance)", "Probability Distributions & Bayes Theorem",
      "Complex Numbers (Geometry & Roots of Unity)", "Conic Sections (Tangents & Normals)",
      "Calculus: Maxima-Minima & Rolles Theorem"
    ]
  }
};

// ── Backward Compatible SUBJECTS constant (defaults to JEE Main) ─────────────
export const SUBJECTS = EXAM_SYLLABUS.jee_main;

export function getUpcomingExamInfo(examId = 'jee_main') {
  const now = new Date();
  const currentYear = now.getFullYear();

  // Annual session cutoffs for the current calendar year:
  const session1Current = new Date(currentYear, 0, 31, 23, 59, 59); // Jan 31
  const session2Current = new Date(currentYear, 3, 15, 23, 59, 59); // Apr 15
  const advCurrent = new Date(currentYear, 4, 31, 23, 59, 59);       // May 31

  if (examId === 'jee_adv') {
    const isAdvCurrentOver = now > advCurrent;
    const targetYear = isAdvCurrentOver ? currentYear + 1 : currentYear;
    const targetDate = `${targetYear}-05-24`;
    const targetName = `JEE Advanced ${targetYear}`;
    const targetOptions = [
      `JEE Advanced ${targetYear} (IIT Target)`,
      `JEE Advanced ${targetYear + 1} (2-Year Target)`,
      `JEE Advanced ${targetYear + 2} (Foundation / 3-Year)`
    ];
    const yearOptions = [
      String(targetYear),
      String(targetYear + 1),
      String(targetYear + 2)
    ];

    return {
      targetYear,
      targetDate,
      targetName,
      targetOptions,
      yearOptions,
      isSession1Over: true,
      nextSessionName: `JEE Advanced ${targetYear}`
    };
  }

  // JEE Main: Session 1 (late Jan) and Session 2 (early Apr)
  const isS1Over = now > session1Current;
  const isS2Over = now > session2Current;

  let targetYear;
  let nextSessionName;
  let targetDate;
  let targetOptions = [];
  let yearOptions = [];

  if (!isS1Over) {
    // Current year Session 1 is in the future
    targetYear = currentYear;
    nextSessionName = `JEE Main ${currentYear} Session 1`;
    targetDate = `${currentYear}-01-24`;
    targetOptions = [
      `JEE Main ${currentYear} Session 1 (Jan)`,
      `JEE Main ${currentYear} Session 2 (Apr)`,
      `JEE Main ${currentYear + 1} (Dropper/Class 11)`,
      `JEE Main ${currentYear + 2} (Foundation)`
    ];
    yearOptions = [String(currentYear), String(currentYear + 1), String(currentYear + 2)];
  } else if (!isS2Over) {
    // Session 1 is OVER, but Session 2 is still ahead
    targetYear = currentYear;
    nextSessionName = `JEE Main ${currentYear} Session 2`;
    targetDate = `${currentYear}-04-08`;
    targetOptions = [
      `JEE Main ${currentYear} Session 2 (Apr)`,
      `JEE Main ${currentYear + 1} Session 1 (Jan)`,
      `JEE Main ${currentYear + 1} Session 2 (Apr)`,
      `JEE Main ${currentYear + 2} (Foundation / Class 11)`
    ];
    yearOptions = [String(currentYear), String(currentYear + 1), String(currentYear + 2)];
  } else {
    // Both Session 1 and Session 2 of current year are OVER (e.g. October 2026)
    // The next upcoming session is Session 1 of next year
    targetYear = currentYear + 1;
    nextSessionName = `JEE Main ${targetYear} Session 1`;
    targetDate = `${targetYear}-01-24`;
    targetOptions = [
      `JEE Main ${targetYear} Session 1 (Jan)`,
      `JEE Main ${targetYear} Session 2 (Apr)`,
      `JEE Main ${targetYear + 1} (Dropper/Class 11)`,
      `JEE Main ${targetYear + 2} (Foundation)`
    ];
    yearOptions = [String(targetYear), String(targetYear + 1), String(targetYear + 2)];
  }

  return {
    targetYear,
    targetDate,
    targetName: nextSessionName,
    targetOptions,
    yearOptions,
    isSession1Over: isS1Over,
    nextSessionName
  };
}

export function getExamConfig(examId = 'jee_main') {
  const base = EXAMS_CONFIG[examId] || EXAMS_CONFIG.jee_main;
  const upcoming = getUpcomingExamInfo(examId);

  return {
    ...base,
    targetDate: upcoming.targetDate,
    targetYear: upcoming.targetYear,
    targetName: upcoming.targetName,
    targetOptions: upcoming.targetOptions,
    yearOptions: upcoming.yearOptions,
    nextSessionName: upcoming.nextSessionName
  };
}

export function getSubjectsForExam(examId = 'jee_main') {
  const syllabus = EXAM_SYLLABUS[examId] || EXAM_SYLLABUS.jee_main;
  return Object.keys(syllabus);
}

export function getChaptersForSubject(examId = 'jee_main', subjectName) {
  const syllabus = EXAM_SYLLABUS[examId] || EXAM_SYLLABUS.jee_main;
  if (!subjectName) {
    const firstSubject = Object.keys(syllabus)[0];
    return syllabus[firstSubject] || [];
  }
  return syllabus[subjectName] || [];
}

