# ResumeAI — AI Resume Generator

A client-side web application for building clean, single-column, ATS-friendly resumes on an A4 layout (`210 × 297 mm`), featuring a split-screen editor, live document preview, job-description alignment, automated quality checks, plain-text export, and browser Print-to-PDF support.

## Features

- **Split-Screen Resume Studio**: Edit candidate details on the left and preview the formatted A4 document in real time on the right.
- **Reference Single-Column A4 Layout**:
  - Centered candidate header with bold name and horizontally aligned, clickable contact links (`Location`, `Email`, `Phone`, `GitHub`, `LinkedIn`, `Portfolio`).
  - Uppercase section headings with clean horizontal dividers in structured order:
    1. `PROFESSIONAL SUMMARY`
    2. `EDUCATION`
    3. `SKILLS`
    4. `WORK EXPERIENCE`
    5. `PROJECTS`
    6. `CERTIFICATIONS & ACHIEVEMENTS`
  - Automatically omits empty sections instead of rendering placeholders.
- **Resume-Type Adaptation**: Supports **Fresher Resume**, **Experienced Professional**, **Internship Resume**, and **Career Transition** profiles, tailoring the generated summary and review checks to your background without fabricating experience, metrics, or skills.
- **Automatic Skill Categorization & Deduplication**: Groups user-supplied skills into `Languages`, `Frameworks & Libraries`, `Databases & Cloud`, `Developer Tools`, `Spoken Languages`, and `Other Skills`, removing duplicate entries while keeping only skills you actually entered.
- **Bullet Polishing**: Cleans capitalization, punctuation, date ranges, and weak passive openers while preserving user-provided facts and numbers.
- **Job Description Alignment**: Optionally paste a target job description to prioritize matching skills and projects and see matched vs. missing keywords in the **ATS & Content Quality Review** panel (without injecting unverified skills into the resume).
- **A4 Page-Fit Check & Export**:
  - Checks whether the generated resume fits on 1 A4 page or flows onto 2 pages.
  - **Copy Text**: Copies an ATS-friendly plain-text version to the clipboard.
  - **Print / PDF**: Uses `@media print` A4 rules for 1:1 preview-to-PDF parity with selectable text and clickable links.
- **Built-in Sample Profiles**: Test immediately with **Sample: Fresher** or **Sample: Experienced** presets.

## Tech Stack

- **HTML5** (`index.html`)
- **CSS3** (`styles.css`)
- **Vanilla JavaScript** (`script.js`)
- **Plus Jakarta Sans** (UI typography via Google Fonts) & **Arial** (A4 resume typography)
- **Font Awesome 6.4.0** (UI icons via CDN)

## Project Structure

```text
ai-resume-generator/
├── index.html   # Landing sections, split-screen Resume Studio form, and preview container
├── styles.css   # SaaS UI styles, responsive layout, A4 resume styling, and @media print rules
├── script.js    # Resume processing, skill categorization, JD matching, quality checks, and DOM UI
└── README.md    # Project documentation
```

## Getting Started

No build step or backend server is required.

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Sneha05-13/AI-resume-generator.git
   cd AI-resume-generator
   ```

2. **Open the application**:
   - Open `index.html` directly in any modern browser, **or**
   - Serve locally via Python:
     ```bash
     python -m http.server 8000
     ```
     Then visit `http://localhost:8000`.

3. **Generate & Export a Resume**:
   - Enter your details (or click **Sample: Fresher** / **Sample: Experienced**).
   - Click **Generate Resume** to inspect the A4 preview and the **ATS & Content Quality Review** notes.
   - Click **Print / PDF** and choose **Save as PDF** with **A4** paper size to export.

## Syntax Check

If you have Node.js installed, you can verify JavaScript syntax with:

```bash
node --check script.js
```
