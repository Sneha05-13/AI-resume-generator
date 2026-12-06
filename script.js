// ============================================================================
// ResumeAI — ATS-Friendly Resume Generation Engine & Workspace UI
// ============================================================================

const hasDOM = typeof document !== 'undefined' && typeof window !== 'undefined';

// Mobile Navigation Toggle & Smooth Scrolling
const mobileMenu = hasDOM ? document.getElementById('mobile-menu') : null;
const navMenu = hasDOM ? document.querySelector('.nav-menu') : null;
const navbar = hasDOM ? document.getElementById('navbar') : null;

function closeMobileMenu() {
    if (!mobileMenu || !navMenu) return;
    mobileMenu.classList.remove('active');
    navMenu.classList.remove('active');
    mobileMenu.setAttribute('aria-expanded', 'false');
}

if (hasDOM && mobileMenu && navMenu) {
    mobileMenu.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('active');
        mobileMenu.classList.toggle('active', isOpen);
        mobileMenu.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('active')) {
            closeMobileMenu();
        }
    });
}

if (hasDOM) {
    document.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', () => closeMobileMenu());
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    window.addEventListener('scroll', () => {
        if (!navbar) return;
        navbar.classList.toggle('scrolled', window.scrollY > 16);
    }, { passive: true });
}

function scrollToDemo() {
    if (!hasDOM) return;
    const aiDemoSection = document.getElementById('aiResumeDemo');
    if (aiDemoSection) {
        aiDemoSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const nameInput = document.getElementById('aiName');
        if (nameInput) {
            setTimeout(() => nameInput.focus({ preventScroll: true }), 450);
        }
    }
}

function playDemo() {
    if (!hasDOM) return;
    const nameInput = document.getElementById('aiName');
    const roleInput = document.getElementById('aiJobRole');
    const skillsInput = document.getElementById('aiSkills');

    if (nameInput && roleInput && skillsInput) {
        if (!nameInput.value.trim() && !roleInput.value.trim() && !skillsInput.value.trim()) {
            loadSampleProfile('fresher');
        }
    }
    scrollToDemo();
}

// ============================================================================
// Utilities & Sanitization
// ============================================================================

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showToast(message, type = 'info') {
    if (!hasDOM) return;
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const iconMap = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        info: 'fa-circle-info'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas ${iconMap[type] || iconMap.info}" aria-hidden="true"></i>
        <span>${escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-exit');
        toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 3200);
}

// ============================================================================
// Resume Content Processing, Categorization, Polishing & JD Alignment
// ============================================================================

const SKILL_CATEGORY_MAP = [
    {
        category: 'Languages',
        keywords: [
            'javascript', 'typescript', 'python', 'java', 'c', 'c++', 'c#', 'go', 'golang',
            'rust', 'ruby', 'php', 'swift', 'kotlin', 'dart', 'scala', 'r', 'sql',
            'html', 'html5', 'css', 'css3', 'bash', 'shell', 'powershell'
        ]
    },
    {
        category: 'Frameworks & Libraries',
        keywords: [
            'react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'vue', 'vue.js', 'nuxt',
            'angular', 'svelte', 'redux', 'zustand', 'tailwind', 'tailwind css', 'tailwindcss',
            'bootstrap', 'material ui', 'mui', 'chakra ui', 'sass', 'scss', 'webpack', 'vite',
            'jquery', 'node.js', 'nodejs', 'express', 'express.js', 'nestjs', 'django', 'flask',
            'fastapi', 'spring', 'spring boot', '.net', 'asp.net', 'laravel', 'ruby on rails',
            'rails', 'graphql', 'rest', 'rest api', 'rest apis', 'restful apis', 'prisma'
        ]
    },
    {
        category: 'Databases & Cloud',
        keywords: [
            'postgresql', 'postgres', 'mysql', 'mongodb', 'redis', 'sqlite', 'oracle',
            'dynamodb', 'firebase', 'firestore', 'supabase', 'mariadb', 'sql server',
            'elasticsearch', 'cassandra', 'aws', 'amazon web services', 'azure', 'gcp',
            'google cloud', 'vercel', 'netlify', 'cloud', 'serverless'
        ]
    },
    {
        category: 'Developer Tools',
        keywords: [
            'docker', 'kubernetes', 'k8s', 'git', 'github', 'gitlab', 'ci/cd',
            'github actions', 'jenkins', 'linux', 'figma', 'jira', 'postman', 'jest',
            'vitest', 'cypress', 'playwright', 'react testing library', 'testing library',
            'vs code', 'terraform', 'nginx', 'npm', 'pnpm', 'yarn'
        ]
    }
];

// Technical dictionary for Job Description keyword extraction (kept focused & accurate)
const KNOWN_JD_TERMS = Array.from(new Set(
    SKILL_CATEGORY_MAP.flatMap((group) => group.keywords).concat([
        'unit testing', 'integration testing', 'e2e testing', 'agile', 'scrum',
        'state management', 'data structures', 'algorithms', 'system design',
        'seo', 'ssr', 'cross-browser compatibility', 'code review', 'debugging',
        'cloud', 'serverless', 'caching', 'security', 'performance optimization'
    ])
));

function cleanWhitespace(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
}

function normalizeDateRange(rawDate) {
    const cleaned = cleanWhitespace(rawDate);
    if (!cleaned) return '';
    return cleaned
        .replace(/\s*(?:--|—|–|-|to)\s*/gi, ' – ')
        .replace(/\bpresent\b/gi, 'Present')
        .replace(/\bcurrent\b/gi, 'Present');
}

function polishBullet(rawLine) {
    let text = cleanWhitespace(rawLine).replace(/^[\u2022•\-*]\s*/, '');
    if (!text) return '';

    // Strengthen weak passive openers without altering user facts or numbers
    const replacements = [
        [/^i\s+(built|created|developed|designed|implemented|managed|led|wrote|tested|deployed|improved|optimized|maintained)\b/i, '$1'],
        [/^worked on\s+(building|creating|developing|designing|implementing|maintaining|improving|testing)\b/i, (_, v) => {
            const verbMap = {
                building: 'Built',
                creating: 'Created',
                developing: 'Developed',
                designing: 'Designed',
                implementing: 'Implemented',
                maintaining: 'Maintained',
                improving: 'Improved',
                testing: 'Tested'
            };
            return verbMap[v.toLowerCase()] || 'Worked on';
        }],
        [/^responsible for\s+(building|creating|developing|designing|implementing|managing|maintaining|testing|leading)\b/i, (_, v) => {
            const verbMap = {
                building: 'Built',
                creating: 'Created',
                developing: 'Developed',
                designing: 'Designed',
                implementing: 'Implemented',
                managing: 'Managed',
                maintaining: 'Maintained',
                testing: 'Tested',
                leading: 'Led'
            };
            return verbMap[v.toLowerCase()] || 'Managed';
        }],
        [/^in charge of\s+/i, 'Led '],
        [/^helped\s+(?:with|to)\s+/i, 'Assisted in ']
    ];

    for (const [pattern, replacement] of replacements) {
        if (pattern.test(text)) {
            text = text.replace(pattern, replacement);
            break;
        }
    }

    // Capitalize first character
    text = text.charAt(0).toUpperCase() + text.slice(1);

    // Ensure clean ending punctuation
    if (!/[.!?]$/.test(text)) {
        text += '.';
    }

    return text;
}

function parseBulletLines(rawText) {
    const lines = String(rawText || '')
        .split(/\r?\n/)
        .map((line) => polishBullet(line))
        .filter(Boolean);

    const seen = new Set();
    const unique = [];
    let duplicatesRemoved = 0;

    for (const line of lines) {
        const key = line.toLowerCase();
        if (seen.has(key)) {
            duplicatesRemoved++;
        } else {
            seen.add(key);
            unique.push(line);
        }
    }

    return { bullets: unique, duplicatesRemoved };
}

function parseUniqueSkills(skillsRaw) {
    const parts = Array.isArray(skillsRaw)
        ? skillsRaw
        : String(skillsRaw || '').split(',');

    const seen = new Set();
    const skills = [];
    let duplicatesRemoved = 0;

    for (const raw of parts) {
        const trimmed = cleanWhitespace(raw);
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) {
            duplicatesRemoved++;
        } else {
            seen.add(key);
            skills.push(trimmed);
        }
    }

    return { skills, duplicatesRemoved };
}

function extractJDKeywords(jobDescription) {
    const text = cleanWhitespace(jobDescription).toLowerCase();
    if (!text) return [];

    const found = [];
    const seen = new Set();

    for (const term of KNOWN_JD_TERMS) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, 'i');
        if (regex.test(text) && !seen.has(term)) {
            seen.add(term);
            found.push(term);
        }
    }

    return found;
}

function normalizeHref(rawUrl) {
    const cleaned = cleanWhitespace(rawUrl);
    if (!cleaned) return '';
    if (/^(?:javascript|data|vbscript):/i.test(cleaned)) return '';
    if (/^https?:\/\//i.test(cleaned)) return cleaned;
    return `https://${cleaned}`;
}

function displayLinkLabel(rawUrl) {
    return cleanWhitespace(rawUrl)
        .replace(/^https?:\/\/(?:www\.)?/i, '')
        .replace(/\/$/, '');
}

function categorizeSkills(skills, jdKeywords = [], spokenLanguages = []) {
    const jdSet = new Set(jdKeywords.map((k) => k.toLowerCase()));
    const buckets = new Map();

    for (const group of SKILL_CATEGORY_MAP) {
        buckets.set(group.category, []);
    }
    buckets.set('Other Skills', []);

    for (const skill of skills) {
        const lower = skill.toLowerCase();
        let matchedCategory = 'Other Skills';

        for (const group of SKILL_CATEGORY_MAP) {
            if (group.keywords.includes(lower)) {
                matchedCategory = group.category;
                break;
            }
        }

        buckets.get(matchedCategory).push(skill);
    }

    const result = [];
    for (const [category, items] of buckets.entries()) {
        if (!items.length) continue;
        // Prioritize JD-matching user skills first without adding any unprovided skills
        const sorted = [...items].sort((a, b) => {
            const aMatch = jdSet.has(a.toLowerCase()) ? 1 : 0;
            const bMatch = jdSet.has(b.toLowerCase()) ? 1 : 0;
            return bMatch - aMatch;
        });
        result.push({ category, items: sorted });
    }

    if (spokenLanguages.length) {
        result.push({ category: 'Spoken Languages', items: spokenLanguages });
    }

    return result;
}

function scoreTextRelevance(text, jdKeywords) {
    if (!jdKeywords.length) return 0;
    const lower = String(text || '').toLowerCase();
    let score = 0;
    for (const kw of jdKeywords) {
        if (lower.includes(kw)) score++;
    }
    return score;
}

function buildProfessionalSummary(processed) {
    const {
        jobRole,
        resumeType,
        skills,
        experience,
        projects,
        education,
        jdAlignment
    } = processed;

    const topSkills = (jdAlignment.matchedUserSkills.length
        ? [...jdAlignment.matchedUserSkills, ...skills.filter((s) => !jdAlignment.matchedUserSkills.includes(s))]
        : skills
    ).slice(0, 5);

    const skillPhrase = topSkills.length
        ? topSkills.join(', ')
        : '';

    const primaryEdu = education[0];
    const eduPhrase = primaryEdu
        ? [primaryEdu.degree, primaryEdu.institution].filter(Boolean).join(' from ')
        : '';

    const primaryExp = experience[0];
    const companyList = experience
        .map((e) => e.company)
        .filter(Boolean)
        .slice(0, 2);

    const projectFocus = projects.length
        ? `Built ${projects.length === 1 ? 'a practical project' : `${projects.length} projects`} including ${projects[0].name}`
        : '';

    if (resumeType === 'fresher') {
        const opener = eduPhrase
            ? `${eduPhrase} graduate targeting a ${jobRole} role.`
            : `Entry-level ${jobRole} candidate with foundational training${skillPhrase ? ` in ${skillPhrase}` : ''}.`;

        const middle = eduPhrase && skillPhrase
            ? `Skilled in ${skillPhrase}, with hands-on academic and personal development work.`
            : '';

        const closer = projectFocus
            ? `${projectFocus}, applying clean structure, usability, and problem-solving to real-world workflows.`
            : `Focused on writing maintainable code and contributing effectively to collaborative engineering teams.`;

        return [opener, middle, closer].filter(Boolean).join(' ');
    }

    if (resumeType === 'internship') {
        const opener = eduPhrase
            ? `${eduPhrase} student seeking a ${jobRole} internship.`
            : `Candidate seeking a ${jobRole} internship${skillPhrase ? ` with practical skills in ${skillPhrase}` : ''}.`;

        const middle = eduPhrase && skillPhrase
            ? `Experienced through coursework and self-directed builds in ${skillPhrase}.`
            : '';

        const closer = projectFocus
            ? `${projectFocus}, demonstrating readiness to contribute to production workflows and learn from engineering teams.`
            : `Eager to apply technical fundamentals to real product tasks in a collaborative team environment.`;

        return [opener, middle, closer].filter(Boolean).join(' ');
    }

    if (resumeType === 'transition') {
        const priorContext = primaryExp && primaryExp.role
            ? `combining prior experience as a ${primaryExp.role}${primaryExp.company ? ` at ${primaryExp.company}` : ''} with `
            : '';
        const opener = `Professional transitioning into a ${jobRole} role, ${priorContext}${skillPhrase ? `technical proficiency in ${skillPhrase}` : 'structured technical training'}.`;
        const closer = projectFocus
            ? `${projectFocus} to deliver practical, user-focused solutions.`
            : `Brings disciplined execution, cross-functional communication, and practical problem-solving.`;
        return [opener, closer].filter(Boolean).join(' ');
    }

    // Experienced Professional
    const expContext = primaryExp
        ? `${jobRole} with professional experience${companyList.length ? ` at ${companyList.join(' and ')}` : ''}${skillPhrase ? `, working across ${skillPhrase}` : ''}.`
        : `${jobRole} with practical background${skillPhrase ? ` in ${skillPhrase}` : ''}.`;

    const secondLine = projects.length
        ? `Delivered ${projects[0].name} and production features with an emphasis on reliability, maintainability, and measurable execution.`
        : `Focused on building reliable, maintainable systems and collaborating effectively across product and engineering teams.`;

    return `${expContext} ${secondLine}`;
}

function processResumeData(rawData) {
    const name = cleanWhitespace(rawData.name);
    const jobRole = cleanWhitespace(rawData.jobRole);
    const resumeType = ['fresher', 'experienced', 'internship', 'transition'].includes(rawData.resumeType)
        ? rawData.resumeType
        : 'fresher';

    const contact = {
        email: cleanWhitespace(rawData.email),
        phone: cleanWhitespace(rawData.phone),
        location: cleanWhitespace(rawData.location),
        github: cleanWhitespace(rawData.github),
        linkedin: cleanWhitespace(rawData.linkedin),
        portfolio: cleanWhitespace(rawData.portfolio),
        links: cleanWhitespace(rawData.links)
    };

    const { skills, duplicatesRemoved: skillDupes } = parseUniqueSkills(rawData.skills);
    const { skills: spokenLanguages } = parseUniqueSkills(rawData.spokenLanguages);
    const jdKeywords = extractJDKeywords(rawData.jobDescription);

    let bulletDupes = 0;

    // Normalize experience entries
    const experience = (Array.isArray(rawData.experience) ? rawData.experience : [])
        .map((item) => {
            const role = cleanWhitespace(item.role);
            const company = cleanWhitespace(item.company);
            const durationRaw = cleanWhitespace(item.duration);
            const duration = normalizeDateRange(durationRaw);
            const { bullets, duplicatesRemoved } = parseBulletLines(item.bullets);
            bulletDupes += duplicatesRemoved;
            return { role, company, duration, durationRaw, bullets };
        })
        .filter((item) => item.role || item.company || item.bullets.length);

    // Normalize project entries & prioritize JD relevance if JD provided
    const projects = (Array.isArray(rawData.projects) ? rawData.projects : [])
        .map((item) => {
            const projectName = cleanWhitespace(item.name);
            const projectRole = cleanWhitespace(item.role);
            const { skills: techStack, duplicatesRemoved: techDupes } = parseUniqueSkills(item.tech);
            bulletDupes += techDupes;
            const { bullets, duplicatesRemoved } = parseBulletLines(item.bullets);
            bulletDupes += duplicatesRemoved;
            const relevance = scoreTextRelevance(`${projectName} ${projectRole} ${techStack.join(' ')} ${bullets.join(' ')}`, jdKeywords);
            return { name: projectName, role: projectRole, techStack, bullets, relevance };
        })
        .filter((item) => item.name || item.bullets.length);

    if (jdKeywords.length) {
        projects.sort((a, b) => b.relevance - a.relevance);
    }

    // Normalize education entries
    const education = (Array.isArray(rawData.education) ? rawData.education : [])
        .map((item) => ({
            degree: cleanWhitespace(item.degree),
            institution: cleanWhitespace(item.institution),
            duration: normalizeDateRange(item.duration),
            durationRaw: cleanWhitespace(item.duration),
            details: cleanWhitespace(item.details)
        }))
        .filter((item) => item.degree || item.institution);

    // Certifications & Achievements
    const certifications = parseUniqueSkills(
        String(rawData.certifications || '').split(/\r?\n/).join(',')
    ).skills;

    const { bullets: achievements, duplicatesRemoved: achDupes } = parseBulletLines(rawData.achievements);
    bulletDupes += achDupes;

    // JD alignment analysis against USER's actual content only
    const userCorpus = [
        jobRole,
        skills.join(' '),
        ...projects.map((p) => `${p.name} ${p.techStack.join(' ')} ${p.bullets.join(' ')}`),
        ...experience.map((e) => `${e.role} ${e.company} ${e.bullets.join(' ')}`)
    ].join(' ').toLowerCase();

    const matchedKeywords = jdKeywords.filter((kw) => userCorpus.includes(kw));
    const missingKeywords = jdKeywords.filter((kw) => !userCorpus.includes(kw));
    const matchedUserSkills = skills.filter((s) => jdKeywords.includes(s.toLowerCase()));

    const categorizedSkills = categorizeSkills(skills, jdKeywords, spokenLanguages);

    const processed = {
        name,
        jobRole,
        resumeType,
        contact,
        skills,
        spokenLanguages,
        categorizedSkills,
        experience,
        projects,
        education,
        certifications,
        achievements,
        jdAlignment: {
            hasJD: Boolean(cleanWhitespace(rawData.jobDescription)),
            jdKeywords,
            matchedKeywords,
            missingKeywords,
            matchedUserSkills
        },
        cleanupStats: {
            skillDupes,
            bulletDupes
        }
    };

    processed.summary = buildProfessionalSummary(processed);
    processed.qualityChecks = runQualityChecks(processed);

    return processed;
}

function runQualityChecks(processed) {
    const warnings = [];
    const passes = [];

    // Contact info checks (flag instead of fabricating)
    const missingContact = [];
    if (!processed.contact.email) missingContact.push('Email');
    if (!processed.contact.phone) missingContact.push('Phone');
    if (!processed.contact.location) missingContact.push('Location');

    if (missingContact.length) {
        warnings.push(`Missing contact details (${missingContact.join(', ')}) — add them in Contact Information instead of leaving recruiters guessing.`);
    } else {
        passes.push('Complete contact header provided.');
    }

    // Resume-type specific checks
    if ((processed.resumeType === 'fresher' || processed.resumeType === 'internship')) {
        if (!processed.projects.length) {
            warnings.push('No projects added. For fresher/internship resumes, 1–3 projects strongly demonstrate practical skills.');
        }
        if (!processed.education.length) {
            warnings.push('No education entry added. Add your degree/program and institution.');
        }
    }

    if (processed.resumeType === 'experienced' && !processed.experience.length) {
        warnings.push('Resume type is Experienced Professional, but no work experience entries were added.');
    }

    // Date consistency checks
    const entriesWithMissingDates = [
        ...processed.experience.filter((e) => !e.duration),
        ...processed.education.filter((e) => !e.duration)
    ];
    if (entriesWithMissingDates.length) {
        warnings.push(`${entriesWithMissingDates.length} experience/education ${entriesWithMissingDates.length === 1 ? 'entry is' : 'entries are'} missing dates or graduation year.`);
    }

    // Duplicate cleanup notification
    const totalDupes = processed.cleanupStats.skillDupes + processed.cleanupStats.bulletDupes;
    if (totalDupes > 0) {
        passes.push(`Removed ${totalDupes} duplicate ${totalDupes === 1 ? 'item' : 'items'} and standardized bullet formatting.`);
    } else {
        passes.push('Single-column ATS layout with clean section headings and selectable text.');
    }

    // JD alignment feedback
    if (processed.jdAlignment.hasJD) {
        const { jdKeywords, matchedKeywords, missingKeywords } = processed.jdAlignment;
        if (jdKeywords.length) {
            passes.push(`Job Description match: ${matchedKeywords.length}/${jdKeywords.length} detected keywords already present in your profile.`);
            if (missingKeywords.length) {
                warnings.push(`JD keywords not in your profile (not added automatically): ${missingKeywords.slice(0, 8).join(', ')}.`);
            }
        } else {
            passes.push('Job description reviewed; no extra unverified skills were injected.');
        }
    }

    return { warnings, passes };
}

// ============================================================================
// Resume Rendering (Single-Column ATS HTML + Plain Text)
// ============================================================================

function getSectionOrder() {
    // Follow the canonical reference section order; empty sections are omitted automatically
    return ['summary', 'education', 'skills', 'experience', 'projects', 'certificationsAndAchievements'];
}

function renderResumeSectionHTML(sectionKey, p) {
    switch (sectionKey) {
        case 'summary':
            return `
                <section class="resume-section">
                    <h3>Professional Summary</h3>
                    <p>${escapeHTML(p.summary)}</p>
                </section>
            `;

        case 'education':
            if (!p.education.length) return '';
            return `
                <section class="resume-section">
                    <h3>Education</h3>
                    ${p.education.map((edu) => {
                        const leftParts = [];
                        if (edu.degree) leftParts.push(`<strong>${escapeHTML(edu.degree)}</strong>`);
                        if (edu.institution) leftParts.push(`<strong>${escapeHTML(edu.institution)}</strong>`);
                        const baseText = leftParts.join(', ');
                        const detailSuffix = edu.details ? ` — ${escapeHTML(edu.details)}` : '';
                        return `
                            <div class="ats-edu-row">
                                <span class="ats-edu-main">${baseText}${detailSuffix}</span>
                                ${edu.duration ? `<span class="ats-entry-meta">${escapeHTML(edu.duration)}</span>` : ''}
                            </div>
                        `;
                    }).join('')}
                </section>
            `;

        case 'skills':
            if (!p.categorizedSkills.length) return '';
            return `
                <section class="resume-section">
                    <h3>Skills</h3>
                    <div class="ats-skills-list">
                        ${p.categorizedSkills.map((group) => `
                            <div class="ats-skill-row">
                                <span class="ats-skill-category">${escapeHTML(group.category)}:</span>
                                <span>${group.items.map((skill) => escapeHTML(skill)).join(', ')}</span>
                            </div>
                        `).join('')}
                    </div>
                </section>
            `;

        case 'experience':
            if (!p.experience.length) return '';
            return `
                <section class="resume-section">
                    <h3>Work Experience</h3>
                    ${p.experience.map((exp) => {
                        const titleParts = [];
                        if (exp.company) titleParts.push(`<strong>${escapeHTML(exp.company)}</strong>`);
                        if (exp.role) titleParts.push(exp.company ? `— ${escapeHTML(exp.role)}` : `<strong>${escapeHTML(exp.role)}</strong>`);
                        return `
                            <div class="ats-entry">
                                <div class="ats-entry-header">
                                    <span class="ats-entry-title">${titleParts.join(' ')}</span>
                                    ${exp.duration ? `<span class="ats-entry-meta">${escapeHTML(exp.duration)}</span>` : ''}
                                </div>
                                ${exp.bullets.length ? `
                                    <ul class="resume-list">
                                        ${exp.bullets.map((b) => `<li>${escapeHTML(b)}</li>`).join('')}
                                    </ul>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}
                </section>
            `;

        case 'projects':
            if (!p.projects.length) return '';
            return `
                <section class="resume-section">
                    <h3>Projects</h3>
                    ${p.projects.map((proj, idx) => {
                        const headerParts = [`<strong>${idx + 1}. ${escapeHTML(proj.name || 'Project')}</strong>`];
                        if (proj.role) {
                            headerParts.push(`— <strong>${escapeHTML(proj.role)}</strong>`);
                        }
                        const techNote = proj.techStack.length
                            ? `<li><strong>Technologies:</strong> ${proj.techStack.map(escapeHTML).join(', ')}</li>`
                            : '';
                        const conciseBullets = proj.bullets.slice(0, 3);
                        return `
                            <div class="ats-entry">
                                <div class="ats-entry-header">
                                    <span class="ats-entry-title">${headerParts.join(' ')}</span>
                                </div>
                                ${(conciseBullets.length || techNote) ? `
                                    <ul class="resume-list ats-project-bullets">
                                        ${conciseBullets.map((b) => `<li>${escapeHTML(b)}</li>`).join('')}
                                        ${techNote}
                                    </ul>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}
                </section>
            `;

        case 'certificationsAndAchievements': {
            const combinedItems = [
                ...p.certifications.map((cert) => cert),
                ...p.achievements.map((ach) => ach)
            ];
            if (!combinedItems.length) return '';
            return `
                <section class="resume-section">
                    <h3>Certifications &amp; Achievements</h3>
                    <ul class="resume-list">
                        ${combinedItems.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}
                    </ul>
                </section>
            `;
        }

        default:
            return '';
    }
}

function buildContactHTMLItems(contact) {
    const items = [];
    if (contact.location) {
        items.push(`<span>${escapeHTML(contact.location)}</span>`);
    }
    if (contact.email) {
        const safeEmail = escapeHTML(contact.email);
        items.push(`<a href="mailto:${safeEmail}">${safeEmail}</a>`);
    }
    if (contact.phone) {
        const cleanTel = escapeHTML(contact.phone.replace(/[^\d+]/g, ''));
        items.push(`<a href="tel:${cleanTel}">${escapeHTML(contact.phone)}</a>`);
    }

    const linkFields = [contact.github, contact.linkedin, contact.portfolio, contact.links].filter(Boolean);
    const seenUrls = new Set();
    for (const rawLink of linkFields) {
        const href = normalizeHref(rawLink);
        const label = displayLinkLabel(rawLink);
        if (!href || !label || seenUrls.has(href.toLowerCase())) continue;
        seenUrls.add(href.toLowerCase());
        items.push(`<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`);
    }

    return items;
}

function generateResumeFromProcessed(p) {
    const contactItems = buildContactHTMLItems(p.contact);

    const orderedSections = getSectionOrder()
        .map((key) => renderResumeSectionHTML(key, p))
        .filter(Boolean)
        .join('');

    return `
        <article class="generated-resume">
            <header class="resume-header">
                <h1 class="resume-name">${escapeHTML(p.name)}</h1>
                ${contactItems.length ? `
                    <div class="resume-contact">
                        ${contactItems.join('<span class="contact-sep" aria-hidden="true">|</span>')}
                    </div>
                ` : ''}
            </header>
            ${orderedSections}
        </article>
    `;
}

function generateResume(data) {
    const processed = processResumeData(data);
    return generateResumeFromProcessed(processed);
}

function buildPlainTextResume(p) {
    const lines = [p.name.toUpperCase()];
    const contactPlain = [
        p.contact.location,
        p.contact.email,
        p.contact.phone,
        p.contact.github ? displayLinkLabel(p.contact.github) : '',
        p.contact.linkedin ? displayLinkLabel(p.contact.linkedin) : '',
        p.contact.portfolio ? displayLinkLabel(p.contact.portfolio) : '',
        p.contact.links ? displayLinkLabel(p.contact.links) : ''
    ].filter(Boolean);
    if (contactPlain.length) lines.push(contactPlain.join(' | '));
    lines.push('');

    for (const key of getSectionOrder()) {
        if (key === 'summary') {
            lines.push('PROFESSIONAL SUMMARY', p.summary, '');
        } else if (key === 'education' && p.education.length) {
            lines.push('EDUCATION');
            p.education.forEach((edu) => {
                const left = [edu.degree, edu.institution].filter(Boolean).join(', ');
                lines.push(`${left}${edu.details ? ` — ${edu.details}` : ''}${edu.duration ? ` (${edu.duration})` : ''}`);
            });
            lines.push('');
        } else if (key === 'skills' && p.categorizedSkills.length) {
            lines.push('SKILLS');
            p.categorizedSkills.forEach((g) => lines.push(`${g.category}: ${g.items.join(', ')}`));
            lines.push('');
        } else if (key === 'experience' && p.experience.length) {
            lines.push('WORK EXPERIENCE');
            p.experience.forEach((e) => {
                const left = [e.company, e.role].filter(Boolean).join(' — ');
                lines.push(`${left}${e.duration ? ` (${e.duration})` : ''}`);
                e.bullets.forEach((b) => lines.push(`- ${b}`));
            });
            lines.push('');
        } else if (key === 'projects' && p.projects.length) {
            lines.push('PROJECTS');
            p.projects.forEach((proj, idx) => {
                lines.push(`${idx + 1}. ${proj.name}${proj.role ? ` — ${proj.role}` : ''}`);
                proj.bullets.slice(0, 3).forEach((b) => lines.push(`- ${b}`));
                if (proj.techStack.length) lines.push(`- Technologies: ${proj.techStack.join(', ')}`);
            });
            lines.push('');
        } else if (key === 'certificationsAndAchievements' && (p.certifications.length || p.achievements.length)) {
            lines.push('CERTIFICATIONS & ACHIEVEMENTS');
            p.certifications.forEach((c) => lines.push(`- ${c}`));
            p.achievements.forEach((a) => lines.push(`- ${a}`));
            lines.push('');
        }
    }

    return lines.join('\n').trim();
}

// ============================================================================
// Workspace UI Helpers, Dynamic Form Lists & Sample Profiles
// ============================================================================

let aiResumeForm, aiResumeOutput, lastProcessedResume = null;

function setWorkspaceStatus(state, label) {
    if (!hasDOM) return;
    const statusEl = document.getElementById('workspaceStatus');
    if (!statusEl) return;
    statusEl.className = `status-pill status-${state}`;
    statusEl.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${escapeHTML(label)}</span>`;
}

function toggleGeneratedActions(visible) {
    if (!hasDOM) return;
    ['btnRegenerate', 'btnCopyResume', 'btnPrintResume'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !visible);
    });
}

function updateDocTitle(name) {
    if (!hasDOM) return;
    const titleEl = document.getElementById('workspaceDocTitle');
    if (!titleEl) return;
    titleEl.textContent = name ? `${name} — Resume` : 'Untitled Resume';
}

function renderQualityReport(processed) {
    if (!hasDOM) return;
    const reportEl = document.getElementById('resumeQualityReport');
    if (!reportEl) return;

    const { warnings, passes } = processed.qualityChecks;
    const typeLabelMap = {
        fresher: 'Fresher Layout',
        experienced: 'Experienced Layout',
        internship: 'Internship Layout',
        transition: 'Transition Layout'
    };

    const jdBadge = processed.jdAlignment.hasJD && processed.jdAlignment.jdKeywords.length
        ? `<span class="quality-badge badge-info">JD Match: ${processed.jdAlignment.matchedKeywords.length}/${processed.jdAlignment.jdKeywords.length}</span>`
        : '';

    const warnBadge = warnings.length
        ? `<span class="quality-badge badge-warn">${warnings.length} Review ${warnings.length === 1 ? 'Note' : 'Notes'}</span>`
        : `<span class="quality-badge badge-good">Ready to Submit</span>`;

    reportEl.innerHTML = `
        <div class="quality-report-header">
            <span class="quality-report-title">
                <i class="fas fa-clipboard-check" aria-hidden="true"></i>
                <span>ATS &amp; Content Quality Review</span>
            </span>
            <div class="quality-badges">
                <span class="quality-badge badge-info">${escapeHTML(typeLabelMap[processed.resumeType] || 'ATS Layout')}</span>
                ${jdBadge}
                ${warnBadge}
            </div>
        </div>
        <ul class="quality-list">
            ${passes.map((msg) => `<li class="item-pass"><i class="fas fa-circle-check" aria-hidden="true"></i><span>${escapeHTML(msg)}</span></li>`).join('')}
            ${warnings.map((msg) => `<li class="item-warn"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i><span>${escapeHTML(msg)}</span></li>`).join('')}
        </ul>
    `;
    reportEl.classList.remove('hidden');
}

function hideQualityReport() {
    if (!hasDOM) return;
    const reportEl = document.getElementById('resumeQualityReport');
    if (reportEl) {
        reportEl.classList.add('hidden');
        reportEl.innerHTML = '';
    }
}

function showLoading() {
    if (!aiResumeOutput) return;
    setWorkspaceStatus('generating', 'Generating...');
    toggleGeneratedActions(false);
    hideQualityReport();

    aiResumeOutput.innerHTML = `
        <div class="loading-state">
            <div>
                <div class="loading-banner">
                    <div class="loading-spinner" aria-hidden="true"></div>
                    <div>
                        <div class="loading-text">Structuring your ATS-friendly resume...</div>
                        <div class="loading-subtext">Categorizing skills, polishing action bullets, and ordering sections</div>
                    </div>
                </div>
                <div class="loading-progress-track" aria-hidden="true">
                    <div class="loading-progress-bar"></div>
                </div>
            </div>
            <div class="skeleton-doc" aria-hidden="true">
                <div class="skeleton-line w-40"></div>
                <div class="skeleton-line w-25"></div>
                <div class="skeleton-line w-90"></div>
                <div class="skeleton-line w-75"></div>
                <div class="skeleton-line w-60"></div>
                <div class="skeleton-line w-90"></div>
                <div class="skeleton-line w-75"></div>
            </div>
        </div>
    `;
}

function showError(message) {
    if (!aiResumeOutput) return;
    setWorkspaceStatus('error', 'Action needed');
    toggleGeneratedActions(false);
    hideQualityReport();

    aiResumeOutput.innerHTML = `
        <div class="error-state">
            <div class="error-icon">
                <i class="fas fa-exclamation-circle" aria-hidden="true"></i>
            </div>
            <h4>Unable to Generate Resume</h4>
            <p>${escapeHTML(message)}</p>
        </div>
    `;
}

function checkA4PageFit() {
    if (!hasDOM || !aiResumeOutput) return { pages: 1, overflowsFirstPage: false };
    const docEl = aiResumeOutput.querySelector('.generated-resume');
    const badgeEl = document.getElementById('previewPageBadge');
    if (!docEl) return { pages: 1, overflowsFirstPage: false };

    // A4 height is 297mm (~1122px at 96dpi). Subtracting 24mm print margins leaves ~1032px content height.
    const maxSinglePagePx = 1122;
    const actualHeight = docEl.scrollHeight;
    const pages = Math.max(1, Math.ceil(actualHeight / maxSinglePagePx));
    const overflowsFirstPage = actualHeight > maxSinglePagePx + 18;

    if (badgeEl) {
        badgeEl.textContent = overflowsFirstPage
            ? `A4 • ~${pages} Pages (flows naturally)`
            : 'A4 • Fits 1 Page';
    }

    return { pages, overflowsFirstPage };
}

function displayResume(resumeHTML) {
    if (!aiResumeOutput) return;
    aiResumeOutput.innerHTML = resumeHTML;
    setWorkspaceStatus('generated', 'Generated');
    toggleGeneratedActions(true);

    const resumeElement = aiResumeOutput.querySelector('.generated-resume');
    if (resumeElement) {
        resumeElement.style.opacity = '0';
        resumeElement.style.transform = 'translateY(12px)';

        requestAnimationFrame(() => {
            resumeElement.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
            resumeElement.style.opacity = '1';
            resumeElement.style.transform = 'translateY(0)';
            checkA4PageFit();
        });
    }
}

// ============================================================================
// Dynamic Form Entry Builders (Experience, Projects, Education)
// ============================================================================

function addExperienceEntry(initial = {}) {
    if (!hasDOM) return;
    const list = document.getElementById('experienceList');
    if (!list) return;

    const index = list.children.length + 1;
    const card = document.createElement('div');
    card.className = 'entry-card';
    card.dataset.entryType = 'experience';
    card.innerHTML = `
        <div class="entry-card-header">
            <span class="entry-card-label">Experience #${index}</span>
            <button type="button" class="btn-remove-entry" aria-label="Remove experience entry">
                <i class="fas fa-trash-can" aria-hidden="true"></i> Remove
            </button>
        </div>
        <div class="form-grid-2">
            <div class="form-group">
                <label>Role / Title</label>
                <input type="text" class="form-input exp-role" placeholder="e.g. Frontend Intern" value="${escapeHTML(initial.role || '')}">
            </div>
            <div class="form-group">
                <label>Company</label>
                <input type="text" class="form-input exp-company" placeholder="e.g. Acme Tech" value="${escapeHTML(initial.company || '')}">
            </div>
        </div>
        <div class="form-group">
            <label>Duration</label>
            <input type="text" class="form-input exp-duration" placeholder="e.g. Jun 2024 – Aug 2024" value="${escapeHTML(initial.duration || '')}">
        </div>
        <div class="form-group">
            <label>Key Contributions <span class="label-muted">(one per line)</span></label>
            <textarea rows="3" class="form-input form-textarea exp-bullets" placeholder="Built reusable React form components...&#10;Reduced page bundle size by 22%...">${escapeHTML(initial.bullets || '')}</textarea>
        </div>
    `;
    card.querySelector('.btn-remove-entry').addEventListener('click', () => card.remove());
    list.appendChild(card);
}

function addProjectEntry(initial = {}) {
    if (!hasDOM) return;
    const list = document.getElementById('projectsList');
    if (!list) return;

    const index = list.children.length + 1;
    const card = document.createElement('div');
    card.className = 'entry-card';
    card.dataset.entryType = 'project';
    card.innerHTML = `
        <div class="entry-card-header">
            <span class="entry-card-label">Project #${index}</span>
            <button type="button" class="btn-remove-entry" aria-label="Remove project entry">
                <i class="fas fa-trash-can" aria-hidden="true"></i> Remove
            </button>
        </div>
        <div class="form-grid-2">
            <div class="form-group">
                <label>Project Title</label>
                <input type="text" class="form-input proj-name" placeholder="e.g. TaskFlow Kanban App" value="${escapeHTML(initial.name || '')}">
            </div>
            <div class="form-group">
                <label>Role <span class="label-muted">(optional)</span></label>
                <input type="text" class="form-input proj-role" placeholder="e.g. Frontend Developer" value="${escapeHTML(initial.role || '')}">
            </div>
        </div>
        <div class="form-group">
            <label>Technologies Used <span class="label-muted">(optional)</span></label>
            <input type="text" class="form-input proj-tech" placeholder="e.g. React, TypeScript, CSS" value="${escapeHTML(initial.tech || '')}">
        </div>
        <div class="form-group">
            <label>Key Bullets <span class="label-muted">(1–3 concise lines)</span></label>
            <textarea rows="3" class="form-input form-textarea proj-bullets" placeholder="Built a drag-and-drop task board with local persistence...&#10;Implemented keyboard shortcuts and filter controls...">${escapeHTML(initial.bullets || '')}</textarea>
        </div>
    `;
    card.querySelector('.btn-remove-entry').addEventListener('click', () => card.remove());
    list.appendChild(card);
}

function addEducationEntry(initial = {}) {
    if (!hasDOM) return;
    const list = document.getElementById('educationList');
    if (!list) return;

    const index = list.children.length + 1;
    const card = document.createElement('div');
    card.className = 'entry-card';
    card.dataset.entryType = 'education';
    card.innerHTML = `
        <div class="entry-card-header">
            <span class="entry-card-label">Education #${index}</span>
            <button type="button" class="btn-remove-entry" aria-label="Remove education entry">
                <i class="fas fa-trash-can" aria-hidden="true"></i> Remove
            </button>
        </div>
        <div class="form-grid-2">
            <div class="form-group">
                <label>Degree / Program</label>
                <input type="text" class="form-input edu-degree" placeholder="e.g. B.Tech in Computer Science" value="${escapeHTML(initial.degree || '')}">
            </div>
            <div class="form-group">
                <label>Institution</label>
                <input type="text" class="form-input edu-institution" placeholder="e.g. National Institute of Technology" value="${escapeHTML(initial.institution || '')}">
            </div>
        </div>
        <div class="form-grid-2">
            <div class="form-group">
                <label>Year / Duration</label>
                <input type="text" class="form-input edu-duration" placeholder="e.g. 2021 – 2025" value="${escapeHTML(initial.duration || '')}">
            </div>
            <div class="form-group">
                <label>GPA / Coursework <span class="label-muted">(optional)</span></label>
                <input type="text" class="form-input edu-details" placeholder="e.g. CGPA: 8.6/10" value="${escapeHTML(initial.details || '')}">
            </div>
        </div>
    `;
    card.querySelector('.btn-remove-entry').addEventListener('click', () => card.remove());
    list.appendChild(card);
}

function collectFormData() {
    const getVal = (id) => {
        const el = document.getElementById(id);
        return el ? el.value.trim() : '';
    };

    const experience = Array.from(document.querySelectorAll('#experienceList .entry-card')).map((card) => ({
        role: card.querySelector('.exp-role')?.value || '',
        company: card.querySelector('.exp-company')?.value || '',
        duration: card.querySelector('.exp-duration')?.value || '',
        bullets: card.querySelector('.exp-bullets')?.value || ''
    }));

    const projects = Array.from(document.querySelectorAll('#projectsList .entry-card')).map((card) => ({
        name: card.querySelector('.proj-name')?.value || '',
        role: card.querySelector('.proj-role')?.value || '',
        tech: card.querySelector('.proj-tech')?.value || '',
        bullets: card.querySelector('.proj-bullets')?.value || ''
    }));

    const education = Array.from(document.querySelectorAll('#educationList .entry-card')).map((card) => ({
        degree: card.querySelector('.edu-degree')?.value || '',
        institution: card.querySelector('.edu-institution')?.value || '',
        duration: card.querySelector('.edu-duration')?.value || '',
        details: card.querySelector('.edu-details')?.value || ''
    }));

    return {
        name: getVal('aiName'),
        jobRole: getVal('aiJobRole'),
        resumeType: getVal('aiResumeType') || 'fresher',
        email: getVal('aiEmail'),
        phone: getVal('aiPhone'),
        location: getVal('aiLocation'),
        github: getVal('aiGithub'),
        linkedin: getVal('aiLinkedin'),
        portfolio: getVal('aiPortfolio'),
        skills: getVal('aiSkills'),
        spokenLanguages: getVal('aiSpokenLanguages'),
        experience,
        projects,
        education,
        certifications: getVal('aiCertifications'),
        achievements: getVal('aiAchievements'),
        jobDescription: getVal('aiJobDescription')
    };
}

// ============================================================================
// Sample Profiles (Fresher & Experienced)
// ============================================================================

const SAMPLE_PROFILES = {
    fresher: {
        name: 'Aarav Mehta',
        jobRole: 'Frontend Developer',
        resumeType: 'fresher',
        email: 'aarav.mehta@example.com',
        phone: '+91 98765 43210',
        location: 'Bengaluru, India',
        github: 'github.com/aaravmehta',
        linkedin: 'linkedin.com/in/aaravmehta',
        portfolio: 'aaravmehta.dev',
        skills: 'JavaScript, TypeScript, React, HTML5, CSS3, Tailwind CSS, Git, REST APIs',
        spokenLanguages: 'English, Hindi',
        experience: [],
        projects: [
            {
                name: 'DevTrack — Issue & Sprint Tracker',
                role: 'Frontend Developer',
                tech: 'React, TypeScript, Tailwind CSS, REST APIs',
                bullets: 'Built a single-page issue tracker with status filters, priority sorting, and keyboard navigation.\nImplemented reusable modal and form validation hooks to prevent duplicate submissions.\nStructured responsive grid layouts across desktop and mobile viewports.'
            },
            {
                name: 'WeatherPulse Forecast Dashboard',
                role: 'Solo Developer',
                tech: 'JavaScript, HTML5, CSS3, OpenWeather API',
                bullets: 'Developed a city weather lookup tool displaying 5-day forecasts and hourly conditions.\nAdded debounced search input and clear offline error handling states.'
            }
        ],
        education: [
            {
                degree: 'B.Tech in Computer Science & Engineering',
                institution: 'PES University, Bengaluru',
                duration: '2021 – 2025',
                details: 'CGPA: 8.7/10'
            }
        ],
        certifications: 'Meta Front-End Developer Certificate (2024)\nResponsive Web Design — freeCodeCamp (2023)',
        achievements: 'Top 10 Finalist out of 120 teams at Campus Web Hackathon 2024',
        jobDescription: 'Looking for an entry-level Frontend Developer proficient in React, TypeScript, JavaScript, HTML5, CSS3, Git, and REST APIs with strong responsive design skills.'
    },
    experienced: {
        name: 'Priya Nair',
        jobRole: 'Senior Software Engineer',
        resumeType: 'experienced',
        email: 'priya.nair@example.com',
        phone: '+1 (415) 555-0192',
        location: 'Seattle, WA',
        github: 'github.com/priyanair',
        linkedin: 'linkedin.com/in/priyanair',
        portfolio: '',
        skills: 'TypeScript, Node.js, React, PostgreSQL, Redis, Docker, AWS, GraphQL, Git',
        spokenLanguages: 'English',
        experience: [
            {
                role: 'Senior Software Engineer',
                company: 'CloudLedger Systems',
                duration: '2022 – Present',
                bullets: 'Architected billing webhook pipelines in Node.js and PostgreSQL processing 1.2M daily events.\nReduced API p95 latency by 38% by introducing Redis read-through caching and query indexing.\nMentored 4 junior engineers through structured code reviews and architecture RFCs.'
            },
            {
                role: 'Software Engineer',
                company: 'BrightCart Commerce',
                duration: '2019 – 2022',
                bullets: 'Built merchant inventory dashboards in React and TypeScript used by 3,500+ retail stores.\nAutomated CI/CD deployment checks with Docker and GitHub Actions, cutting release rollbacks by 45%.'
            }
        ],
        projects: [
            {
                name: 'QueryLens SQL Analyzer',
                role: 'Creator & Maintainer',
                tech: 'TypeScript, PostgreSQL, Node.js',
                bullets: 'Created an internal CLI tool that flags unindexed table scans in pull requests before merge.'
            }
        ],
        education: [
            {
                degree: 'B.S. in Computer Science',
                institution: 'University of Washington',
                duration: '2015 – 2019',
                details: 'GPA: 3.8/4.0'
            }
        ],
        certifications: 'AWS Certified Solutions Architect – Associate (2023)',
        achievements: '',
        jobDescription: 'Seeking a Senior Software Engineer experienced with Node.js, TypeScript, PostgreSQL, Redis, Docker, AWS, and React to build scalable backend services.'
    }
};

function loadSampleProfile(profileKey) {
    if (!hasDOM) return;
    const sample = SAMPLE_PROFILES[profileKey] || SAMPLE_PROFILES.fresher;

    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
    };

    setVal('aiName', sample.name);
    setVal('aiJobRole', sample.jobRole);
    setVal('aiResumeType', sample.resumeType);
    setVal('aiEmail', sample.email);
    setVal('aiPhone', sample.phone);
    setVal('aiLocation', sample.location);
    setVal('aiGithub', sample.github);
    setVal('aiLinkedin', sample.linkedin);
    setVal('aiPortfolio', sample.portfolio);
    setVal('aiSkills', sample.skills);
    setVal('aiSpokenLanguages', sample.spokenLanguages);
    setVal('aiCertifications', sample.certifications);
    setVal('aiAchievements', sample.achievements);
    setVal('aiJobDescription', sample.jobDescription);

    const expList = document.getElementById('experienceList');
    const projList = document.getElementById('projectsList');
    const eduList = document.getElementById('educationList');
    if (expList) expList.innerHTML = '';
    if (projList) projList.innerHTML = '';
    if (eduList) eduList.innerHTML = '';

    sample.experience.forEach((e) => addExperienceEntry(e));
    sample.projects.forEach((p) => addProjectEntry(p));
    sample.education.forEach((ed) => addEducationEntry(ed));

    const accExp = document.getElementById('accordionExperience');
    const accProj = document.getElementById('accordionProjects');
    const accEdu = document.getElementById('accordionEducation');
    if (accExp) accExp.open = sample.experience.length > 0;
    if (accProj) accProj.open = sample.projects.length > 0;
    if (accEdu) accEdu.open = sample.education.length > 0;

    clearAllFieldErrors();
    updateDocTitle(sample.name);
}

// ============================================================================
// Inline Validation & DOM Initialization
// ============================================================================

function setFieldError(groupId, errorId, message) {
    if (!hasDOM) return;
    const group = document.getElementById(groupId);
    const errorEl = document.getElementById(errorId);
    if (group) group.classList.add('has-error');
    if (errorEl) errorEl.textContent = message;
}

function clearFieldError(groupId, errorId) {
    if (!hasDOM) return;
    const group = document.getElementById(groupId);
    const errorEl = document.getElementById(errorId);
    if (group) group.classList.remove('has-error');
    if (errorEl) errorEl.textContent = '';
}

function clearAllFieldErrors() {
    clearFieldError('groupName', 'errorName');
    clearFieldError('groupJobRole', 'errorJobRole');
    clearFieldError('groupSkills', 'errorSkills');
}

if (hasDOM) {
    document.addEventListener('DOMContentLoaded', () => {
        // Active nav section tracking
        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.nav-link[data-section]');
        if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
            const navObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const activeId = entry.target.id;
                        navLinks.forEach((link) => {
                            link.classList.toggle('active', link.dataset.section === activeId);
                        });
                    }
                });
            }, { threshold: 0.3, rootMargin: '-80px 0px -35% 0px' });
            sections.forEach((section) => navObserver.observe(section));
        }

        aiResumeForm = document.getElementById('aiResumeForm');
        aiResumeOutput = document.getElementById('aiResumeOutput');

        const nameInput = document.getElementById('aiName');
        const roleInput = document.getElementById('aiJobRole');
        const skillsInput = document.getElementById('aiSkills');
        const generateBtn = document.getElementById('btnGenerate');
        const sampleFresherBtn = document.getElementById('btnSampleFresher');
        const sampleExpBtn = document.getElementById('btnSampleFill');
        const regenBtn = document.getElementById('btnRegenerate');
        const copyBtn = document.getElementById('btnCopyResume');
        const printBtn = document.getElementById('btnPrintResume');
        const contactSalesBtn = document.getElementById('btnContactSales');

        document.getElementById('btnAddExperience')?.addEventListener('click', () => {
            addExperienceEntry();
            const acc = document.getElementById('accordionExperience');
            if (acc) acc.open = true;
        });

        document.getElementById('btnAddProject')?.addEventListener('click', () => {
            addProjectEntry();
            const acc = document.getElementById('accordionProjects');
            if (acc) acc.open = true;
        });

        document.getElementById('btnAddEducation')?.addEventListener('click', () => {
            addEducationEntry();
            const acc = document.getElementById('accordionEducation');
            if (acc) acc.open = true;
        });

        // Start with one clean blank Project and Education slot for discoverability
        addProjectEntry();
        addEducationEntry();

        nameInput?.addEventListener('input', () => {
            clearFieldError('groupName', 'errorName');
            updateDocTitle(nameInput.value.trim());
        });
        roleInput?.addEventListener('input', () => clearFieldError('groupJobRole', 'errorJobRole'));
        skillsInput?.addEventListener('input', () => clearFieldError('groupSkills', 'errorSkills'));

        sampleFresherBtn?.addEventListener('click', () => {
            loadSampleProfile('fresher');
            showToast('Fresher profile loaded. Click "Generate Resume" to preview.', 'info');
        });

        sampleExpBtn?.addEventListener('click', () => {
            loadSampleProfile('experienced');
            showToast('Experienced profile loaded. Click "Generate Resume" to preview.', 'info');
        });

        regenBtn?.addEventListener('click', () => {
            aiResumeForm?.requestSubmit();
        });

        copyBtn?.addEventListener('click', async () => {
            if (!lastProcessedResume) return;
            const plain = buildPlainTextResume(lastProcessedResume);
            try {
                await navigator.clipboard.writeText(plain);
                showToast('ATS plain-text resume copied to clipboard.', 'success');
            } catch {
                showToast('Unable to copy automatically — please select text in the preview.', 'error');
            }
        });

        printBtn?.addEventListener('click', () => {
            const fit = checkA4PageFit();
            if (fit.overflowsFirstPage) {
                showToast(`Document flows onto ~${fit.pages} A4 pages. Choose "Save as PDF" with A4 paper in the print dialog.`, 'info');
            }
            window.print();
        });

        contactSalesBtn?.addEventListener('click', () => {
            showToast('Try the AI Resume Generator above or reach out via our support channels.', 'info');
            scrollToDemo();
        });

        if (!aiResumeForm || !aiResumeOutput) return;

        aiResumeForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = collectFormData();
            clearAllFieldErrors();

            let hasError = false;
            if (!formData.name) {
                setFieldError('groupName', 'errorName', 'Please enter your full name.');
                hasError = true;
            }
            if (!formData.jobRole) {
                setFieldError('groupJobRole', 'errorJobRole', 'Please enter your target job role.');
                hasError = true;
            }
            if (!formData.skills) {
                setFieldError('groupSkills', 'errorSkills', 'Please enter at least one skill.');
                hasError = true;
            }

            if (hasError) {
                showError('Please fill in all required fields (Name, Target Role, and Technical Skills).');
                showToast('Please complete all required resume fields.', 'error');
                return;
            }

            updateDocTitle(formData.name);

            if (generateBtn) {
                generateBtn.disabled = true;
                generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i><span>Generating...</span>';
            }

            showLoading();

            // Simulate AI processing
            await new Promise((resolve) => setTimeout(resolve, 1400));

            const processed = processResumeData(formData);
            lastProcessedResume = processed;

            const resumeHTML = generateResumeFromProcessed(processed);
            displayResume(resumeHTML);
            renderQualityReport(processed);

            if (generateBtn) {
                generateBtn.disabled = false;
                generateBtn.innerHTML = '<i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i><span>Generate Resume</span>';
            }

            showToast('ATS-friendly resume generated!', 'success');
        });
    });
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        processResumeData,
        generateResume,
        generateResumeFromProcessed,
        buildPlainTextResume,
        categorizeSkills,
        polishBullet,
        extractJDKeywords,
        SAMPLE_PROFILES
    };
}
