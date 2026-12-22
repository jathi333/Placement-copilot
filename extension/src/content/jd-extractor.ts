interface ExtractedJobPayload {
  title: string;
  company: string;
  location: string;
  text: string;
  url: string;
  source: 'selection' | 'json-ld' | 'site-selector' | 'heuristic';
  extractedAt: string;
}

const JD_KEYWORDS = [
  'responsibilities',
  'requirements',
  'qualifications',
  'skills',
  'experience',
  'eligibility',
  'job description',
  'what you will do',
  'what we are looking for',
  'about the role',
  'preferred',
  'b.tech',
  'cgpa',
  'python',
  'java',
  'machine learning',
  'software engineer',
  'developer',
  'intern',
  'campus',
];

function cleanText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripHtml(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return cleanText(div.innerText || div.textContent || '');
}

function safeQueryText(selectors: string[]): string {
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    const text = cleanText((el as HTMLElement | null)?.innerText || el?.textContent || '');
    if (text) return text;
  }
  return '';
}

function extractJsonLdJob(): Partial<ExtractedJobPayload> | null {
  const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent || '');
      const candidates = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
          ? parsed['@graph']
          : [parsed];
      for (const item of candidates) {
        const type = item?.['@type'];
        const isJob =
          type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'));
        if (!isJob) continue;
        const parts: string[] = [];
        if (item.title) parts.push(`Role: ${String(item.title)}`);
        if (item.hiringOrganization?.name)
          parts.push(`Company: ${String(item.hiringOrganization.name)}`);
        if (item.description) parts.push(stripHtml(String(item.description)));
        if (item.qualifications) parts.push(`Qualifications:\n${stripHtml(String(item.qualifications))}`);
        if (item.skills) parts.push(`Skills: ${String(item.skills)}`);
        if (item.experienceRequirements) {
          parts.push(
            `Experience: ${
              typeof item.experienceRequirements === 'string'
                ? item.experienceRequirements
                : JSON.stringify(item.experienceRequirements)
            }`,
          );
        }
        const location =
          item.jobLocation?.address?.addressLocality ||
          item.jobLocation?.[0]?.address?.addressLocality ||
          item.jobLocation?.address?.addressRegion ||
          '';
        const text = cleanText(parts.join('\n\n'));
        if (text.length >= 120) {
          return {
            title: cleanText(String(item.title || '')),
            company: cleanText(String(item.hiringOrganization?.name || '')),
            location: cleanText(String(location || '')),
            text,
            source: 'json-ld',
          };
        }
      }
    } catch {
      // Ignore invalid JSON-LD blocks
    }
  }
  return null;
}

function extractBySiteSelectors(): Partial<ExtractedJobPayload> | null {
  const host = window.location.hostname.toLowerCase();

  const siteConfigs: Array<{
    match: string[];
    description: string[];
    title: string[];
    company: string[];
    location: string[];
  }> = [
    {
      match: ['linkedin.com'],
      description: [
        '.jobs-description__content',
        '.jobs-box__html-content',
        '#job-details',
        '.show-more-less-html__markup',
      ],
      title: [
        '.job-details-jobs-unified-top-card__job-title h1',
        '.jobs-unified-top-card__job-title',
        '.top-card-layout__title',
      ],
      company: [
        '.job-details-jobs-unified-top-card__company-name',
        '.jobs-unified-top-card__company-name',
        '.topcard__org-name-link',
      ],
      location: [
        '.job-details-jobs-unified-top-card__bullet',
        '.topcard__flavor--bullet',
      ],
    },
    {
      match: ['naukri.com'],
      description: ['.styles_JDC__dang-inner-html__h0K4t', '.job-desc', '[class*="dang-inner-html"]'],
      title: ['.styles_jd-header-title__rZwM1', 'h1.jd-header-title', 'h1'],
      company: ['.styles_jd-header-comp-name__MvqAI a', '.jd-header-comp-name a'],
      location: ['.styles_jhc__location__W_pVs', '.loc'],
    },
    {
      match: ['internshala.com'],
      description: ['.internship_details', '#about_company', '.individual_internship_details'],
      title: ['.profile_on_detail_page', 'h1.heading_4_5', 'h1'],
      company: ['.company_name a', '.heading_6.company_name'],
      location: ['#location_names a', '.location_link'],
    },
    {
      match: ['indeed.'],
      description: ['#jobDescriptionText', '.jobsearch-jobDescriptionText'],
      title: ['h1[data-testid="jobsearch-JobInfoHeader-title"]', 'h1.jobsearch-JobInfoHeader-title'],
      company: ['[data-testid="inlineHeader-companyName"]', '.jobsearch-InlineCompanyRating-companyHeader'],
      location: ['[data-testid="inlineHeader-companyLocation"]'],
    },
    {
      match: ['greenhouse.io'],
      description: ['#content', '.job__description'],
      title: ['.app-title', 'h1.section-header', 'h1'],
      company: ['.company-name'],
      location: ['.location'],
    },
    {
      match: ['lever.co'],
      description: ['[data-qa="job-description"]', '.section-wrapper.page-full-width'],
      title: ['.posting-headline h2', 'h2'],
      company: ['.main-header-logo img[alt]'],
      location: ['.posting-categories .location'],
    },
    {
      match: ['myworkdayjobs.com'],
      description: ['[data-automation-id="jobPostingDescription"]'],
      title: ['[data-automation-id="jobPostingHeader"]', 'h2'],
      company: [],
      location: ['[data-automation-id="locations"]'],
    },
    {
      match: ['unstop.com', 'joinsuperset.com'],
      description: ['[class*="description"]', '.job-description', 'main'],
      title: ['h1', 'h2'],
      company: ['[class*="company"]', '[class*="org"]'],
      location: ['[class*="location"]'],
    },
  ];

  for (const cfg of siteConfigs) {
    if (!cfg.match.some((m) => host.includes(m))) continue;
    const text = safeQueryText(cfg.description);
    if (text.length >= 120) {
      return {
        title: safeQueryText(cfg.title),
        company: safeQueryText(cfg.company),
        location: safeQueryText(cfg.location),
        text,
        source: 'site-selector',
      };
    }
  }
  return null;
}

function guessTitleAndCompany(): { title: string; company: string } {
  const h1 = cleanText(document.querySelector('h1')?.textContent || '');
  const docTitle = cleanText(document.title || '');
  const ogSite =
    document.querySelector('meta[property="og:site_name"]')?.getAttribute('content') || '';

  let company = cleanText(ogSite);
  if (!company && docTitle.includes(' - ')) {
    const parts = docTitle.split(' - ').map((p) => p.trim());
    if (parts.length >= 2) company = parts[1];
  } else if (!company && docTitle.includes(' | ')) {
    const parts = docTitle.split(' | ').map((p) => p.trim());
    if (parts.length >= 2) company = parts[parts.length - 1];
  }
  return {
    title: h1 && h1.length <= 120 ? h1 : docTitle.slice(0, 120),
    company: company.slice(0, 80),
  };
}

function extractHeuristicJD(): Partial<ExtractedJobPayload> {
  const candidates = Array.from(
    document.querySelectorAll(
      'main, article, section, [role="main"], [class*="job"], [class*="description"], [id*="job"], [id*="description"]',
    ),
  );

  let bestText = '';
  let bestScore = -1;

  const evalNode = (el: Element) => {
    const htmlEl = el as HTMLElement;
    const tag = htmlEl.tagName.toLowerCase();
    if (['nav', 'header', 'footer', 'aside', 'script', 'style'].includes(tag)) return;
    const text = cleanText(htmlEl.innerText || '');
    if (text.length < 180 || text.length > 35000) return;

    const lower = text.toLowerCase();
    let keywordHits = 0;
    for (const kw of JD_KEYWORDS) {
      if (lower.includes(kw)) keywordHits += 1;
    }

    // Penalize overly giant wrappers like full body when a focused section matches
    const lengthFactor = Math.min(text.length, 6000) / 1000;
    const densityPenalty = text.length > 15000 ? 4 : 0;
    const score = keywordHits * 3 + lengthFactor - densityPenalty;

    if (score > bestScore) {
      bestScore = score;
      bestText = text;
    }
  };

  candidates.forEach(evalNode);

  if (!bestText) {
    bestText = cleanText(document.body?.innerText || '').slice(0, 20000);
  }

  const guess = guessTitleAndCompany();
  return {
    title: guess.title,
    company: guess.company,
    location: '',
    text: bestText.slice(0, 25000),
    source: 'heuristic',
  };
}

export function extractJobDescription(): ExtractedJobPayload {
  const now = new Date().toISOString();
  const url = window.location.href;

  // 1. Prefer explicit user text selection if substantial
  const selection = cleanText(window.getSelection()?.toString() || '');
  if (selection.length >= 60) {
    const guess = guessTitleAndCompany();
    return {
      title: guess.title,
      company: guess.company,
      location: '',
      text: selection.slice(0, 25000),
      url,
      source: 'selection',
      extractedAt: now,
    };
  }

  // 2. Site-specific selectors (richest visible content)
  const siteHit = extractBySiteSelectors();
  if (siteHit?.text) {
    const guess = guessTitleAndCompany();
    return {
      title: siteHit.title || guess.title,
      company: siteHit.company || guess.company,
      location: siteHit.location || '',
      text: siteHit.text.slice(0, 25000),
      url,
      source: 'site-selector',
      extractedAt: now,
    };
  }

  // 3. Schema.org JobPosting JSON-LD
  const jsonLdHit = extractJsonLdJob();
  if (jsonLdHit?.text) {
    return {
      title: jsonLdHit.title || '',
      company: jsonLdHit.company || '',
      location: jsonLdHit.location || '',
      text: jsonLdHit.text.slice(0, 25000),
      url,
      source: 'json-ld',
      extractedAt: now,
    };
  }

  // 4. Heuristic DOM fallback
  const heuristic = extractHeuristicJD();
  return {
    title: heuristic.title || '',
    company: heuristic.company || '',
    location: heuristic.location || '',
    text: heuristic.text || '',
    url,
    source: 'heuristic',
    extractedAt: now,
  };
}

// Invoked via PlacementCopilotJDExtractor.extractJobDescription() in the IIFE footer
// so chrome.scripting.executeScript receives the returned payload directly.
