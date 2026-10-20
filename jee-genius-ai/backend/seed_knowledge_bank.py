"""
Zero-Cost Knowledge Bank Pre-Seeder for JEE Genius AI
Populates the AICache table in SQLite/PostgreSQL (Supabase) with high-yield
Formula Sheets, Short Notes, and Mind Maps for Physics, Chemistry, and Mathematics.
"""

import hashlib
import json
from database import engine, SessionLocal, Base
from models import AICache

def make_hash(feature_type: str, prompt: str) -> str:
    key = f"{feature_type}:{prompt.strip().lower()}"
    return hashlib.sha256(key.encode("utf-8")).hexdigest()

# ── High-Yield JEE PCM Knowledge Database ─────────────────────────────────────

KNOWLEDGE_DATA = [
    # ── 1. PHYSICS: Rotational Motion ─────────────────────────────────────────
    {
        "type": "formula",
        "keywords": ["rotational motion", "system of particles & rotational motion", "rotational dynamics"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Physics — System of Particles & Rotational Motion",
        "response": r"""# 🚀 System of Particles & Rotational Motion — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Relations

### 1. Center of Mass (COM)
- **Discrete Particles:** $\vec{R}_{cm} = \frac{\sum m_i \vec{r}_i}{\sum m_i}$
- **Continuous Mass Distribution:** $\vec{R}_{cm} = \frac{\int \vec{r} \, dm}{\int dm}$
- **Velocity & Acceleration of COM:** $\vec{V}_{cm} = \frac{\sum m_i \vec{v}_i}{M_{total}}$, $\vec{A}_{cm} = \frac{\vec{F}_{ext}}{M_{total}}$

### 2. Moment of Inertia ($I$)
- **General Form:** $I = \sum m_i r_i^2 = \int r^2 \, dm = M K^2$ ($K$ = radius of gyration)
- **Parallel Axis Theorem:** $I = I_{cm} + M d^2$
- **Perpendicular Axis Theorem (Planar Lamina):** $I_z = I_x + I_y$
- **Standard Bodies:**
  - Ring (axis through center $\perp$ plane): $I = MR^2$
  - Disc: $I = \frac{1}{2} MR^2$
  - Solid Cylinder: $I = \frac{1}{2} MR^2$
  - Solid Sphere: $I = \frac{2}{5} MR^2$
  - Hollow Sphere: $I = \frac{2}{3} MR^2$
  - Thin Rod (length $L$, about center $\perp$): $I = \frac{1}{12} ML^2$; (about end): $I = \frac{1}{3} ML^2$

### 3. Torque & Angular Momentum
- **Torque:** $\vec{\tau} = \vec{r} \times \vec{F} = I \vec{\alpha} = \frac{d\vec{L}}{dt}$
- **Angular Momentum:** $\vec{L} = \vec{r} \times \vec{p} = I \vec{\omega}$
- **Combined Translation + Rotation:** $\vec{L}_O = \vec{r}_{cm} \times M\vec{v}_{cm} + I_{cm} \vec{\omega}$
- **Conservation of Angular Momentum:** If $\tau_{ext} = 0 \implies L = I_1 \omega_1 = I_2 \omega_2 = \text{const}$

### 4. Pure Rolling on Rough Surface
- **Condition for Pure Rolling:** $v_{cm} = R\omega$, $a_{cm} = R\alpha$
- **Total Kinetic Energy:** $K_{total} = \frac{1}{2} M v_{cm}^2 + \frac{1}{2} I_{cm} \omega^2 = \frac{1}{2} M v_{cm}^2 \left(1 + \frac{K^2}{R^2}\right)$
- **Acceleration on Inclined Plane ($\theta$):**
  $$a = \frac{g \sin\theta}{1 + \frac{I_{cm}}{MR^2}} = \frac{g \sin\theta}{1 + \frac{K^2}{R^2}}$$
- **Minimum Friction for Pure Rolling on Incline:** $\mu_{min} = \frac{\tan\theta}{1 + \frac{R^2}{K^2}}$

---

## ⚡ High-Yield Shortcuts & Traps
> ⚠️ **Common Trap:** The Perpendicular Axis Theorem ($I_z = I_x + I_y$) is **only valid for 2D laminar objects** (like discs, rings, sheets). Never apply it to solid spheres or cylinders!
>
> 💡 **JEE Pro Shortcut:** When finding acceleration of a rolling body down an incline:
> Solid Sphere ($K^2/R^2 = 2/5$) $\implies a = \frac{5}{7} g \sin\theta$ (Fastest) > Disc ($K^2/R^2 = 1/2$) $\implies a = \frac{2}{3} g \sin\theta$ > Hollow Sphere ($K^2/R^2 = 2/3$) $\implies a = \frac{3}{5} g \sin\theta$ > Ring/Hollow Cylinder ($K^2/R^2 = 1$) $\implies a = \frac{1}{2} g \sin\theta$ (Slowest).
"""
    },

    # ── 2. PHYSICS: Electrostatics & Capacitance ──────────────────────────────
    {
        "type": "formula",
        "keywords": ["electrostatics", "electrostatics & capacitance", "electric charges and fields"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Physics — Electrostatics & Capacitance",
        "response": r"""# ⚡ Electrostatics & Capacitance — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Relations

### 1. Coulomb's Law & Electric Field
- **Coulomb's Law:** $\vec{F} = \frac{1}{4\pi \varepsilon_0} \frac{q_1 q_2}{r^2} \hat{r}$ where $\frac{1}{4\pi\varepsilon_0} = 9 \times 10^9 \text{ N}\cdot\text{m}^2/\text{C}^2$
- **Electric Field ($\vec{E}$):** $\vec{E} = -\nabla V = -\left(\frac{\partial V}{\partial x} \hat{i} + \frac{\partial V}{\partial y} \hat{j} + \frac{\partial V}{\partial z} \hat{k}\right)$
- **Standard Electric Fields:**
  - Infinitely long wire ($\lambda$): $E = \frac{2k\lambda}{r} = \frac{\lambda}{2\pi \varepsilon_0 r}$
  - Infinite non-conducting sheet ($\sigma$): $E = \frac{\sigma}{2\varepsilon_0}$
  - Conducting plate ($\sigma$): $E = \frac{\sigma}{\varepsilon_0}$
  - Ring on axial point at distance $x$: $E = \frac{k Q x}{(R^2 + x^2)^{3/2}}$ (Max at $x = R/\sqrt{2}$)

### 2. Electric Potential ($V$) & Gauss's Law
- **Potential Due to Point Charge:** $V = \frac{k q}{r}$
- **Potential Energy ($U$):** $U = \frac{k q_1 q_2}{r}$
- **Electric Dipole:**
  - Dipole Moment: $\vec{p} = q (2\vec{a})$ (Directed $-q \to +q$)
  - Axial Field ($r \gg a$): $E_{axis} = \frac{2kp}{r^3}$; Equatorial Field: $E_{eq} = \frac{kp}{r^3}$
  - Torque on Dipole: $\vec{\tau} = \vec{p} \times \vec{E}$; Potential Energy: $U = -\vec{p} \cdot \vec{E}$
- **Gauss's Law:** $\oint \vec{E} \cdot d\vec{A} = \frac{Q_{enclosed}}{\varepsilon_0}$

### 3. Capacitors & Dielectrics
- **Parallel Plate Capacitor:** $C_0 = \frac{\varepsilon_0 A}{d}$
- **With Dielectric Slab of thickness $t$ ($K$):** $C = \frac{\varepsilon_0 A}{d - t + \frac{t}{K}}$
- **Energy Stored:** $U = \frac{1}{2} C V^2 = \frac{Q^2}{2C} = \frac{1}{2} Q V$
- **Energy Density ($u_e$):** $u_e = \frac{1}{2} \varepsilon_0 E^2$
- **Combination:**
  - Series: $\frac{1}{C_{eq}} = \frac{1}{C_1} + \frac{1}{C_2} + \dots$
  - Parallel: $C_{eq} = C_1 + C_2 + \dots$

---

## ⚡ High-Yield Shortcuts & Traps
> ⚠️ **Common Trap:** When a dielectric slab is inserted:
> - **Battery Connected ($V = \text{const}$):** $C \to KC$, $Q \to KQ$, $V \to V$, $E \to E$, $U \to KU$.
> - **Battery Disconnected ($Q = \text{const}$):** $C \to KC$, $Q \to Q$, $V \to V/K$, $E \to E/K$, $U \to U/K$.
"""
    },

    # ── 3. CHEMISTRY: Chemical Thermodynamics ─────────────────────────────────
    {
        "type": "formula",
        "keywords": ["chemical thermodynamics", "thermodynamics"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Chemistry — Chemical Thermodynamics",
        "response": r"""# 🔥 Chemical Thermodynamics — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Relations

### 1. First Law of Thermodynamics
- **First Law:** $\Delta U = q + w$ (IUPAC sign convention: $w > 0$ for work done on system)
- **Pressure-Volume Work:** $w = -\int P_{ext} \, dV$
  - Reversible Isothermal Expansion (Ideal Gas): $w_{rev} = -2.303 nRT \log_{10}\left(\frac{V_2}{V_1}\right) = -2.303 nRT \log_{10}\left(\frac{P_1}{P_2}\right)$
  - Irreversible Isothermal Expansion: $w_{irrev} = -P_{ext} (V_2 - V_1)$
  - Reversible Adiabatic ($q = 0$): $P V^\gamma = \text{const}$, $T V^{\gamma-1} = \text{const}$, $T^\gamma P^{1-\gamma} = \text{const}$
  - Adiabatic Work: $w = n C_v (T_2 - T_1) = \frac{P_2 V_2 - P_1 V_1}{\gamma - 1} = \frac{n R (T_2 - T_1)}{\gamma - 1}$

### 2. Enthalpy & Heat Capacity
- **Enthalpy ($H$):** $H = U + PV \implies \Delta H = \Delta U + \Delta n_g R T$
- **Molar Heat Capacities:**
  - $C_p - C_v = R$ (Mayer's relation)
  - $\gamma = \frac{C_p}{C_v}$ (Monoatomic: $\gamma = 5/3$; Diatomic: $\gamma = 7/5$; Polyatomic: $\gamma = 4/3$)
  - $\Delta U = n C_v \Delta T$; $\Delta H = n C_p \Delta T$

### 3. Second & Third Laws of Thermodynamics
- **Entropy Change ($\Delta S$):** $\Delta S = \int \frac{dq_{rev}}{T} = n C_v \ln\left(\frac{T_2}{T_1}\right) + n R \ln\left(\frac{V_2}{V_1}\right)$
  - Isothermal Process: $\Delta S = n R \ln\left(\frac{V_2}{V_1}\right)$
  - Isobaric Process: $\Delta S = n C_p \ln\left(\frac{T_2}{T_1}\right)$
  - Phase Transition: $\Delta S_{fusion} = \frac{\Delta H_{fusion}}{T_m}$, $\Delta S_{vap} = \frac{\Delta H_{vap}}{T_b}$
- **Gibbs Free Energy ($\Delta G$):** $\Delta G = \Delta H - T \Delta S$
  - $\Delta G < 0 \implies$ Spontaneous
  - $\Delta G = 0 \implies$ Equilibrium ($\Delta G^\circ = -RT \ln K_{eq} = -2.303 RT \log_{10} K_{eq}$)
  - $\Delta G > 0 \implies$ Non-spontaneous

---

## ⚡ High-Yield Shortcuts & Traps
> 💡 **Spontaneity Cheat Matrix:**
> | $\Delta H$ | $\Delta S$ | $\Delta G = \Delta H - T\Delta S$ | Spontaneity |
> | :--- | :--- | :--- | :--- |
> | $-$ (Exothermic) | $+$ | Always negative | Spontaneous at all $T$ |
> | $+$ (Endothermic) | $-$ | Always positive | Non-spontaneous at all $T$ |
> | $-$ (Exothermic) | $-$ | Negative at low $T$ | Spontaneous at Low $T$ |
> | $+$ (Endothermic) | $+$ | Negative at high $T$ | Spontaneous at High $T$ ($T > \Delta H / \Delta S$) |
"""
    },

    # ── 4. MATHEMATICS: Matrices & Determinants ───────────────────────────────
    {
        "type": "formula",
        "keywords": ["matrices and determinants", "matrices", "determinants"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Mathematics — Matrices and Determinants",
        "response": r"""# 🔢 Matrices & Determinants — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Properties

### 1. Determinant Properties
- $|A^T| = |A|$
- $|k A| = k^n |A|$ (for an $n \times n$ matrix $A$)
- $|A B| = |A| \cdot |B|$
- $|A^{-1}| = \frac{1}{|A|}$ (provided $|A| \neq 0$)
- $|A^k| = |A|^k$

### 2. Adjoint of a Matrix ($\text{adj}(A)$)
- $A \cdot (\text{adj} A) = (\text{adj} A) \cdot A = |A| \cdot I_n$
- $|\text{adj}(A)| = |A|^{n-1}$
- $|\text{adj}(\text{adj}(A))| = |A|^{(n-1)^2}$
- $\text{adj}(\text{adj}(A)) = |A|^{n-2} \cdot A$
- $\text{adj}(A B) = \text{adj}(B) \cdot \text{adj}(A)$
- $\text{adj}(k A) = k^{n-1} \text{adj}(A)$
- Matrix Inverse: $A^{-1} = \frac{\text{adj}(A)}{|A|}$

### 3. System of Linear Equations (Cramer's Rule & Matrix Method)
For system $A X = B$:
- **Case 1: $|A| \neq 0$** $\implies$ **Unique Solution** (Consistent, $X = A^{-1} B$).
- **Case 2: $|A| = 0$ and $(\text{adj} A) \cdot B \neq O$** $\implies$ **No Solution / Inconsistent**.
- **Case 3: $|A| = 0$ and $(\text{adj} A) \cdot B = O$** $\implies$ **Infinitely Many Solutions** (or inconsistent for special planes).

### 4. Special Matrices & Eigenvalues
- **Orthogonal Matrix:** $A A^T = I \implies |A| = \pm 1$
- **Idempotent Matrix:** $A^2 = A \implies$ Eigenvalues are 0 or 1.
- **Involutory Matrix:** $A^2 = I \implies |A| = \pm 1$
- **Nilpotent Matrix:** $A^k = O \implies |A| = 0$
- **Symmetric Matrix:** $A^T = A$; **Skew-Symmetric:** $A^T = -A$ (Diagonal elements = 0, determinant of odd order skew-symmetric = 0).

---

## ⚡ High-Yield Shortcuts & Traps
> 💡 **JEE 1-Second Shortcut:** For a $3 \times 3$ matrix $A$ with $|A| = 4$:
> - $|2A| = 2^3 \times 4 = 32$
> - $|\text{adj}(A)| = |A|^{3-1} = 4^2 = 16$
> - $|\text{adj}(\text{adj}(A))| = |A|^{(3-1)^2} = 4^4 = 256$
"""
    },

    # ── 5. MATHEMATICS: Definite & Indefinite Integrals ────────────────────────
    {
        "type": "formula",
        "keywords": ["integrals", "integrals (definite & indefinite)", "definite integration"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Mathematics — Integrals (Definite & Indefinite)",
        "response": r"""# 🧮 Integrals (Definite & Indefinite) — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Properties

### 1. Standard Indefinite Integrals
- $\int \frac{dx}{x^2 + a^2} = \frac{1}{a} \tan^{-1}\left(\frac{x}{a}\right) + C$
- $\int \frac{dx}{x^2 - a^2} = \frac{1}{2a} \ln\left|\frac{x-a}{x+a}\right| + C$
- $\int \frac{dx}{\sqrt{a^2 - x^2}} = \sin^{-1}\left(\frac{x}{a}\right) + C$
- $\int \frac{dx}{\sqrt{x^2 \pm a^2}} = \ln\left|x + \sqrt{x^2 \pm a^2}\right| + C$
- $\int \sqrt{a^2 - x^2} \, dx = \frac{x}{2}\sqrt{a^2 - x^2} + \frac{a^2}{2} \sin^{-1}\left(\frac{x}{a}\right) + C$
- $\int e^x [f(x) + f'(x)] \, dx = e^x f(x) + C$

### 2. Definite Integral Master Properties (King's Property)
- **P-4 (King's Rule):** $\int_a^b f(x) \, dx = \int_a^b f(a + b - x) \, dx$
- **Special Case (0 to a):** $\int_0^a f(x) \, dx = \int_0^a f(a - x) \, dx$
- **Even / Odd Functions:**
  $$\int_{-a}^a f(x) \, dx = \begin{cases} 2 \int_0^a f(x) \, dx & \text{if } f(-x) = f(x) \text{ (Even)} \\ 0 & \text{if } f(-x) = -f(x) \text{ (Odd)} \end{cases}$$
- **Periodic Functions (Period $T$):**
  - $\int_0^{nT} f(x) \, dx = n \int_0^T f(x) \, dx$
  - $\int_a^{a + nT} f(x) \, dx = n \int_0^T f(x) \, dx$ (independent of $a$)

### 3. Leibniz Rule (Differentiation Under Integral Sign)
$$\frac{d}{dx} \left[ \int_{u(x)}^{v(x)} f(t) \, dt \right] = f(v(x)) \cdot v'(x) - f(u(x)) \cdot u'(x)$$

### 4. Walli's Formula
For $\int_0^{\pi/2} \sin^m x \cos^n x \, dx$:
$$I = \frac{(m-1)(m-3)\dots(1\text{ or }2) \times (n-1)(n-3)\dots(1\text{ or }2)}{(m+n)(m+n-2)\dots(1\text{ or }2)} \times K$$
*(where $K = \frac{\pi}{2}$ if both $m, n$ are even, else $K = 1$)*

---

## ⚡ High-Yield Shortcuts & Traps
> 💡 **JEE 5-Second King's Rule Trap:** Whenever you see integrals of the form:
> $I = \int_a^b \frac{f(x)}{f(x) + f(a+b-x)} \, dx \implies I = \frac{b - a}{2}$
> Example: $\int_{\pi/6}^{\pi/3} \frac{\sqrt{\sin x}}{\sqrt{\sin x} + \sqrt{\cos x}} \, dx = \frac{\pi/3 - \pi/6}{2} = \frac{\pi}{12}$
"""
    },

    # ── 6. PHYSICS: Ray & Wave Optics ─────────────────────────────────────────
    {
        "type": "formula",
        "keywords": ["ray optics", "wave optics", "optics", "ray optics & optical instruments"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Physics — Ray Optics & Optical Instruments",
        "response": r"""# 🔭 Ray & Wave Optics — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Relations

### 1. Refraction at Spherical Surface & Lenses
- **Spherical Surface Formula:** $\frac{\mu_2}{v} - \frac{\mu_1}{u} = \frac{\mu_2 - \mu_1}{R}$
- **Lens Maker's Formula:** $\frac{1}{f} = (\mu_{rel} - 1)\left(\frac{1}{R_1} - \frac{1}{R_2}\right)$
- **Thin Lens Equation:** $\frac{1}{v} - \frac{1}{u} = \frac{1}{f}$
- **Combination of Thin Lenses in Contact:** $\frac{1}{F} = \frac{1}{f_1} + \frac{1}{f_2}$, $P = P_1 + P_2$
- **Lenses Separated by Distance $d$:** $\frac{1}{F} = \frac{1}{f_1} + \frac{1}{f_2} - \frac{d}{f_1 f_2}$

### 2. Prism & Dispersion
- **Prism Relation:** $A = r_1 + r_2$, $\delta = i + e - A$
- **Minimum Deviation ($\delta_m$):** $\mu = \frac{\sin\left(\frac{A + \delta_m}{2}\right)}{\sin(A/2)}$
- **Small Angle Prism ($A \le 10^\circ$):** $\delta \approx (\mu - 1)A$
- **Dispersive Power ($\omega$):** $\omega = \frac{\delta_v - \delta_r}{\delta_y} = \frac{\mu_v - \mu_r}{\mu_y - 1}$

### 3. Wave Optics (YDSE)
- **Path Difference:** $\Delta x = \frac{y d}{D} = d \sin\theta$
- **Bright Fringes (Maxima):** $\Delta x = n\lambda \implies y_n = \frac{n\lambda D}{d}$
- **Dark Fringes (Minima):** $\Delta x = (2n-1)\frac{\lambda}{2} \implies y_n = (2n-1)\frac{\lambda D}{2d}$
- **Fringe Width ($\beta$):** $\beta = \frac{\lambda D}{d}$
- **Resultant Intensity with Phase Difference $\phi$:** $I = I_1 + I_2 + 2\sqrt{I_1 I_2}\cos\phi = 4I_0 \cos^2(\phi/2)$ (if $I_1=I_2=I_0$)

---

## ⚡ High-Yield Shortcuts & Traps
> ⚠️ **Common Trap:** When a lens of refractive index $\mu_L$ is immersed in a liquid of refractive index $\mu_m > \mu_L$, its nature reverses! A convex lens becomes diverging (concave) in such a liquid.
>
> 💡 **JEE Shortcut:** If YDSE is immersed in a liquid of refractive index $\mu$, the fringe width becomes $\beta' = \frac{\beta}{\mu}$.
"""
    },

    # ── 7. CHEMISTRY: Chemical Bonding & Molecular Structure ──────────────────
    {
        "type": "formula",
        "keywords": ["chemical bonding", "chemical bonding & molecular structure", "bonding"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Chemistry — Chemical Bonding & Molecular Structure",
        "response": r"""# ⚛️ Chemical Bonding & Molecular Structure — JEE Master Sheet

## 📐 Essential Concepts & Rules

### 1. Hybridization & VSEPR Geometry
- **Steric Number (SN):** $\text{SN} = \frac{1}{2}[V + M - C + A]$
  - $V$ = Valence electrons on central atom
  - $M$ = Monovalent surrounding atoms (H, F, Cl, Br, I)
  - $C$ = Cationic charge, $A$ = Anionic charge
- **Geometry vs Shape Table:**
  - $\text{SN} = 2$ ($sp$): Linear ($180^\circ$) e.g., $\text{BeCl}_2, \text{CO}_2$
  - $\text{SN} = 3$ ($sp^2$): Trigonal planar ($120^\circ$) / Bent ($1 \text{ lp}$) e.g., $\text{BF}_3, \text{SO}_2$
  - $\text{SN} = 4$ ($sp^3$): Tetrahedral ($109.5^\circ$) / Pyramidal ($1 \text{ lp}, \approx 107^\circ$) / Bent ($2 \text{ lp}, \approx 104.5^\circ$) e.g., $\text{CH}_4, \text{NH}_3, \text{H}_2\text{O}$
  - $\text{SN} = 5$ ($sp^3d$): Trigonal Bipyramidal / See-saw ($1 \text{ lp}$) / T-shaped ($2 \text{ lp}$) / Linear ($3 \text{ lp}$) e.g., $\text{PCl}_5, \text{SF}_4, \text{ClF}_3, \text{XeF}_2$
  - $\text{SN} = 6$ ($sp^3d^2$): Octahedral / Square Pyramidal ($1 \text{ lp}$) / Square Planar ($2 \text{ lp}$) e.g., $\text{SF}_6, \text{BrF}_5, \text{XeF}_4$

### 2. Molecular Orbital Theory (MOT)
- **Bond Order:** $\text{Bond Order (BO)} = \frac{N_b - N_a}{2}$
- **Filling Order ($\le 14$ electrons e.g., $\text{B}_2, \text{C}_2, \text{N}_2$):**
  $$\sigma 1s < \sigma^* 1s < \sigma 2s < \sigma^* 2s < (\pi 2p_x = \pi 2p_y) < \sigma 2p_z < (\pi^* 2p_x = \pi^* 2p_y) < \sigma^* 2p_z$$
- **Filling Order ($> 14$ electrons e.g., $\text{O}_2, \text{F}_2$):**
  $$\sigma 1s < \sigma^* 1s < \sigma 2s < \sigma^* 2s < \sigma 2p_z < (\pi 2p_x = \pi 2p_y) < (\pi^* 2p_x = \pi^* 2p_y) < \sigma^* 2p_z$$
- **Paramagnetism:** Molecules with unpaired electrons in MOs (e.g., $\text{O}_2, \text{B}_2, \text{NO}$) are paramagnetic.

### 3. Dipole Moment & Fajan's Rule
- **Dipole Moment:** $\mu = q \times d$ ($1\text{ Debye} = 3.33 \times 10^{-30} \text{ C}\cdot\text{m}$)
- **Fajan's Rule (Covalent Character increases with):**
  - Small cation + Large anion + High charge on ions + Pseudo-inert gas configuration ($18e^-$ shell like $\text{Cu}^+, \text{Ag}^+$).

---

## ⚡ High-Yield Shortcuts & Traps
> 💡 **JEE 3-Second Bond Order Trick:**
> - $14 e^- (\text{N}_2) \to \text{BO} = 3.0$
> - $13 e^- / 15 e^- \to \text{BO} = 2.5$
> - $12 e^- / 16 e^- (\text{O}_2) \to \text{BO} = 2.0$
> - $11 e^- / 17 e^- \to \text{BO} = 1.5$
> - $10 e^- / 18 e^- \to \text{BO} = 1.0$
"""
    },

    # ── 8. MATHEMATICS: Vectors & 3D Geometry ─────────────────────────────────
    {
        "type": "formula",
        "keywords": ["vector algebra", "vectors & 3d geometry", "three dimensional geometry", "vectors"],
        "prompt_template": "Generate a comprehensive, high-yield JEE formula sheet for Mathematics — Vectors & 3D Geometry",
        "response": r"""# 📐 Vectors & 3D Geometry — JEE Formula & Concept Sheet

## 📐 Essential Formulas & Relations

### 1. Vector Products
- **Dot Product:** $\vec{a} \cdot \vec{b} = |\vec{a}| |\vec{b}| \cos\theta \implies \cos\theta = \frac{\vec{a} \cdot \vec{b}}{|\vec{a}||\vec{b}|}$
- **Projection of $\vec{a}$ on $\vec{b}$:** $\text{Proj}_{\vec{b}}\vec{a} = \frac{\vec{a} \cdot \vec{b}}{|\vec{b}|}$
- **Cross Product:** $\vec{a} \times \vec{b} = |\vec{a}||\vec{b}|\sin\theta \, \hat{n}$
- **Scalar Triple Product (Box Product):** $[\vec{a} \; \vec{b} \; \vec{c}] = \vec{a} \cdot (\vec{b} \times \vec{c}) = \begin{vmatrix} a_1 & a_2 & a_3 \\ b_1 & b_2 & b_3 \\ c_1 & c_2 & c_3 \end{vmatrix}$
  - Volume of Parallelepiped = $|[\vec{a} \; \vec{b} \; \vec{c}]|$
  - Condition for Coplanarity: $[\vec{a} \; \vec{b} \; \vec{c}] = 0$
- **Vector Triple Product:** $\vec{a} \times (\vec{b} \times \vec{c}) = (\vec{a} \cdot \vec{c})\vec{b} - (\vec{a} \cdot \vec{b})\vec{c}$ *(BAC - CAB rule)*

### 2. Line in 3D Space
- **Vector Equation:** $\vec{r} = \vec{a} + \lambda \vec{b}$
- **Cartesian Equation:** $\frac{x - x_1}{a} = \frac{y - y_1}{b} = \frac{z - z_1}{c}$
- **Shortest Distance Between Skew Lines:**
  $$d = \left| \frac{(\vec{a}_2 - \vec{a}_1) \cdot (\vec{b}_1 \times \vec{b}_2)}{|\vec{b}_1 \times \vec{b}_2|} \right|$$
- **Condition for Intersecting Lines:** $(\vec{a}_2 - \vec{a}_1) \cdot (\vec{b}_1 \times \vec{b}_2) = 0$

### 3. Plane in 3D Space
- **Vector Equation:** $\vec{r} \cdot \vec{n} = d$ or $(\vec{r} - \vec{a}) \cdot \vec{n} = 0$
- **Perpendicular Distance from Point $(x_1, y_1, z_1)$ to Plane $Ax+By+Cz+D=0$:**
  $$d = \frac{|Ax_1 + By_1 + Cz_1 + D|}{\sqrt{A^2 + B^2 + C^2}}$$
- **Angle Between Line ($\vec{b}$) and Plane ($\vec{n}$):** $\sin\theta = \frac{|\vec{b} \cdot \vec{n}|}{|\vec{b}||\vec{n}|}$

---

## ⚡ High-Yield Shortcuts & Traps
> ⚠️ **Common Trap:** Angle between a line and a plane uses $\sin\theta$, while angle between two lines or two planes uses $\cos\theta$.
>
> 💡 **JEE Shortest Distance 10-Second Test:** When calculating shortest distance between two lines, if $\vec{b}_1 \parallel \vec{b}_2$ (parallel lines), use $d = \frac{|(\vec{a}_2 - \vec{a}_1) \times \vec{b}|}{|\vec{b}|}$.
"""
    }
]

def seed_cache():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    inserted = 0
    updated = 0

    try:
        for item in KNOWLEDGE_DATA:
            feature_type = str(item["type"])
            prompt = str(item["prompt_template"])
            response = str(item["response"])
            keywords: list[str] = list(item.get("keywords", []))
            subject = str(item.get("subject", "Physics"))
            primary_keyword = keywords[0] if keywords else "general"
            
            # Generate hashes for all associated keywords/prompts
            hashes_to_seed = [
                make_hash(feature_type, prompt),
                make_hash(feature_type, f"Generate formula sheet for {primary_keyword}"),
                make_hash("tutor", f"Explain {primary_keyword} formulas and concepts"),
                make_hash("general", primary_keyword)
            ]

            for kw in keywords:
                hashes_to_seed.append(make_hash(feature_type, kw))
                hashes_to_seed.append(make_hash(feature_type, f"Generate a comprehensive, high-yield JEE formula sheet for {subject} — {kw}"))
                
                # Match exact frontend formula prompt
                frontend_formula_prompt = f"""Generate a complete revision formula & concept sheet for {subject} — {kw}.

## {kw} — Key Formula & Concept Sheet

### Essential Formulas & Laws
List every important formula with clear variable definitions.

### High-Yield Shortcuts & Constants
### Top Traps & Common Exam Mistakes
### Most Asked Question Patterns in Recent Exams

Be thorough and use clean mathematical/chemical notation."""
                hashes_to_seed.append(make_hash("formula", frontend_formula_prompt))

                # Match exact frontend short notes prompt
                frontend_notes_prompt = f"""Generate crisp revision notes for {subject} — {kw}.

## {kw} — Quick Revision Notes

### Core Concepts (5-7 bullet points)
### Key Definitions & Principles
### Important Relations & Rules
### High-Weightage Subtopics
### Rapid Revision Summary (Revise in 10 mins)

Keep it concise, high-yield, and easy to review."""
                hashes_to_seed.append(make_hash("notes", frontend_notes_prompt))

                # Match exact frontend mindmap prompt
                frontend_mindmap_prompt = f"""Create an exam-calibrated visual mind map for: "{kw}"

Return ONLY valid JSON, no extra text:
{{
  "center": "{kw}",
  "branches": [
    {{
      "name": "Branch Name",
      "color": "#HEX",
      "leaves": ["leaf 1", "leaf 2"]
    }}
  ]
}}"""
                hashes_to_seed.append(make_hash("mindmap", frontend_mindmap_prompt))

            for q_hash in hashes_to_seed:
                existing = db.query(AICache).filter_by(query_hash=q_hash).first()
                if not existing:
                    entry = AICache(
                        query_hash=q_hash,
                        prompt=prompt,
                        response=response,
                        type=feature_type,
                        hit_count=10
                    )
                    db.add(entry)
                    inserted += 1
                else:
                    setattr(existing, "response", response)
                    updated += 1
        
        db.commit()
        print(f"[OK] Pre-seeding complete: {inserted} new cached entries created, {updated} updated.")
    except Exception as e:
        db.rollback()
        print("[ERROR] Pre-seeding error:", str(e).encode('ascii', 'ignore').decode('ascii'))
    finally:
        db.close()

if __name__ == "__main__":
    seed_cache()

