import os
import re
import urllib.parse
from fastapi import APIRouter, Depends
from security import get_current_user

router = APIRouter(prefix="/api/ncert", tags=["ncert"])
NCERT_DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'ncert')

# -----------------------------------------------------------------------------
# 100% ORIGINAL HIGH-YIELD JEE CONCEPT DIGESTS & OFFICIAL PORTAL DIRECTORY
# (No third-party coaching copyrighted PDFs. Full compliance with DPDP & Copyright Law)
# -----------------------------------------------------------------------------
CURATED_HIGH_YIELD_SYLLABUS = {
    'Class 11': {
        'PHYSICS': [
            {"title": "Units, Dimensions & Error Analysis", "chapter": 1, "isOriginal": True},
            {"title": "Kinematics 1D & 2D Motion", "chapter": 2, "isOriginal": True},
            {"title": "Laws of Motion & Friction", "chapter": 3, "isOriginal": True},
            {"title": "Work, Energy & Power", "chapter": 4, "isOriginal": True},
            {"title": "Rotational Motion & Centre of Mass", "chapter": 5, "isOriginal": True},
            {"title": "Gravitation & Keplerian Orbits", "chapter": 6, "isOriginal": True},
            {"title": "Mechanical Properties of Solids & Fluids", "chapter": 7, "isOriginal": True},
            {"title": "Thermal Physics & Thermodynamics", "chapter": 8, "isOriginal": True},
            {"title": "Kinetic Theory of Gases (KTG)", "chapter": 9, "isOriginal": True},
            {"title": "Oscillations & Simple Harmonic Motion", "chapter": 10, "isOriginal": True},
            {"title": "Waves & Doppler Effect", "chapter": 11, "isOriginal": True},
        ],
        'CHEMISTRY': [
            {"title": "Some Basic Concepts of Chemistry (Mole Concept)", "chapter": 1, "isOriginal": True},
            {"title": "Structure of Atom & Quantum Numbers", "chapter": 2, "isOriginal": True},
            {"title": "Classification of Elements & Periodicity", "chapter": 3, "isOriginal": True},
            {"title": "Chemical Bonding & Molecular Structure", "chapter": 4, "isOriginal": True},
            {"title": "Chemical Thermodynamics & Enthalpy", "chapter": 5, "isOriginal": True},
            {"title": "Equilibrium (Physical & Ionic)", "chapter": 6, "isOriginal": True},
            {"title": "Redox Reactions & Oxidation States", "chapter": 7, "isOriginal": True},
            {"title": "Organic Chemistry: Some Basic Principles & Techniques", "chapter": 8, "isOriginal": True},
            {"title": "Hydrocarbons (Alkanes, Alkenes, Alkynes & Aromatic)", "chapter": 9, "isOriginal": True},
        ],
        'MATHEMATICS': [
            {"title": "Sets, Relations and Functions", "chapter": 1, "isOriginal": True},
            {"title": "Trigonometric Functions & Identities", "chapter": 2, "isOriginal": True},
            {"title": "Complex Numbers and Quadratic Equations", "chapter": 3, "isOriginal": True},
            {"title": "Linear Inequalities & Modulus Functions", "chapter": 4, "isOriginal": True},
            {"title": "Permutations and Combinations", "chapter": 5, "isOriginal": True},
            {"title": "Binomial Theorem & Expansions", "chapter": 6, "isOriginal": True},
            {"title": "Sequences and Series (AP, GP, HP)", "chapter": 7, "isOriginal": True},
            {"title": "Straight Lines & Pair of Straight Lines", "chapter": 8, "isOriginal": True},
            {"title": "Conic Sections (Circle, Parabola, Ellipse, Hyperbola)", "chapter": 9, "isOriginal": True},
            {"title": "Limits and Derivatives (Calculus Foundation)", "chapter": 10, "isOriginal": True},
            {"title": "Statistics & Measures of Dispersion", "chapter": 11, "isOriginal": True},
            {"title": "Probability Basics", "chapter": 12, "isOriginal": True},
        ]
    },
    'Class 12': {
        'PHYSICS': [
            {"title": "Electrostatics & Electric Charges", "chapter": 1, "isOriginal": True},
            {"title": "Electrostatic Potential & Capacitance", "chapter": 2, "isOriginal": True},
            {"title": "Current Electricity & Circuits", "chapter": 3, "isOriginal": True},
            {"title": "Moving Charges and Magnetism (Biot-Savart)", "chapter": 4, "isOriginal": True},
            {"title": "Magnetism and Matter", "chapter": 5, "isOriginal": True},
            {"title": "Electromagnetic Induction (EMI)", "chapter": 6, "isOriginal": True},
            {"title": "Alternating Current (AC) & Resonance", "chapter": 7, "isOriginal": True},
            {"title": "Electromagnetic Waves", "chapter": 8, "isOriginal": True},
            {"title": "Ray Optics and Optical Instruments", "chapter": 9, "isOriginal": True},
            {"title": "Wave Optics (Interference & Diffraction)", "chapter": 10, "isOriginal": True},
            {"title": "Dual Nature of Radiation and Matter (Photoelectric)", "chapter": 11, "isOriginal": True},
            {"title": "Atoms & Bohr Model", "chapter": 12, "isOriginal": True},
            {"title": "Nuclei & Radioactivity", "chapter": 13, "isOriginal": True},
            {"title": "Semiconductor Electronics & Logic Gates", "chapter": 14, "isOriginal": True},
        ],
        'CHEMISTRY': [
            {"title": "Solutions & Colligative Properties", "chapter": 1, "isOriginal": True},
            {"title": "Electrochemistry & Nernst Equation", "chapter": 2, "isOriginal": True},
            {"title": "Chemical Kinetics & Rate Laws", "chapter": 3, "isOriginal": True},
            {"title": "The d- and f-Block Elements", "chapter": 4, "isOriginal": True},
            {"title": "Coordination Compounds & CFT", "chapter": 5, "isOriginal": True},
            {"title": "Haloalkanes and Haloarenes", "chapter": 6, "isOriginal": True},
            {"title": "Alcohols, Phenols and Ethers", "chapter": 7, "isOriginal": True},
            {"title": "Aldehydes, Ketones and Carboxylic Acids", "chapter": 8, "isOriginal": True},
            {"title": "Amines and Diazonium Salts", "chapter": 9, "isOriginal": True},
            {"title": "Biomolecules & Polymers", "chapter": 10, "isOriginal": True},
        ],
        'MATHEMATICS': [
            {"title": "Relations and Functions (Equivalence & Invertibility)", "chapter": 1, "isOriginal": True},
            {"title": "Inverse Trigonometric Functions", "chapter": 2, "isOriginal": True},
            {"title": "Matrices & Matrix Operations", "chapter": 3, "isOriginal": True},
            {"title": "Determinants & Cramer's Rule", "chapter": 4, "isOriginal": True},
            {"title": "Continuity and Differentiability", "chapter": 5, "isOriginal": True},
            {"title": "Applications of Derivatives (Maxima & Minima, Tangents)", "chapter": 6, "isOriginal": True},
            {"title": "Integrals (Indefinite & Definite)", "chapter": 7, "isOriginal": True},
            {"title": "Application of Integrals (Area under Curves)", "chapter": 8, "isOriginal": True},
            {"title": "Differential Equations (Linear & Exact)", "chapter": 9, "isOriginal": True},
            {"title": "Vector Algebra (Dot & Cross Products)", "chapter": 10, "isOriginal": True},
            {"title": "Three-Dimensional Geometry (Lines & Planes)", "chapter": 11, "isOriginal": True},
            {"title": "Linear Programming Problems (LPP)", "chapter": 12, "isOriginal": True},
            {"title": "Probability (Bayes' Theorem & Distributions)", "chapter": 13, "isOriginal": True},
        ]
    }
}

@router.get("/books")
def get_ncert_books(current_user: dict = Depends(get_current_user)):
    """
    Returns curated original JEE Genius AI concept handbooks alongside
    official authorized NCERT government portal links.
    """
    response_data = {
        'Class 11': {},
        'Class 12': {}
    }

    for class_key in ['Class 11', 'Class 12']:
        for subject, chapters in CURATED_HIGH_YIELD_SYLLABUS[class_key].items():
            response_data[class_key][subject] = []
            for ch in chapters:
                response_data[class_key][subject].append({
                    "title": f"{class_key} {subject.title()} — {ch['title']}",
                    "chapter": ch['chapter'],
                    "subject": subject.title(),
                    "chunks": "Original AI Guide",
                    "isOriginal": True,
                    "isPremium": False,
                    "officialPortalUrl": "https://ncert.nic.in/textbook.php",
                    "disclaimer": "Original study guide by JEE Genius AI. Not affiliated with NCERT/NTA.",
                    "notesUrl": f"/notes?subject={urllib.parse.quote(str(subject.title()))}&topic={urllib.parse.quote(str(ch['title']))}"
                })

    return response_data
