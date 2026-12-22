import type { AnalysisResult } from '../types';
import { downloadTextFile, sanitizeFileSlug } from './utils';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateMarkdownReport(analysis: AnalysisResult, resumeName: string): string {
  const lines: string[] = [];
  lines.push(`# Placement Copilot — Resume Analysis Report`);
  lines.push('');
  lines.push(`- **Resume:** ${resumeName}`);
  lines.push(`- **Company:** ${analysis.jobMeta.company}`);
  lines.push(`- **Role:** ${analysis.jobMeta.role}`);
  lines.push(`- **Overall Match Score:** **${analysis.overallScore}/100** (${analysis.verdict})`);
  lines.push(`- **Eligibility:** ${analysis.eligibility.status}`);
  lines.push(`- **Analyzed:** ${new Date(analysis.analyzedAt).toLocaleString()}`);
  lines.push(`- **Model:** ${analysis.modelUsed}`);
  lines.push('');
  lines.push(`## Honest Summary`);
  lines.push(analysis.honestSummary);
  lines.push('');
  lines.push(`## Weighted Score Breakdown`);
  lines.push(`| Category | Weight | Score | Weighted | Notes |`);
  lines.push(`| --- | --- | --- | --- | --- |`);
  const entries = [
    ['Technical Skills', analysis.breakdown.technicalSkills],
    ['Project Relevance', analysis.breakdown.projectRelevance],
    ['Experience', analysis.breakdown.experience],
    ['Education & Eligibility', analysis.breakdown.educationEligibility],
    ['Keywords', analysis.breakdown.keywords],
  ] as const;
  for (const [label, b] of entries) {
    lines.push(
      `| ${label} | ${b.weight}% | ${b.score}/100 | ${b.weightedContribution} | ${b.explanation.replace(/\|/g, '\\|')} |`,
    );
  }
  lines.push('');
  lines.push(`## Skills Gap`);
  lines.push(
    `**Matching (${analysis.matchingSkills.length}):** ${analysis.matchingSkills.map((s) => s.name).join(', ') || 'None detected'}`,
  );
  lines.push('');
  lines.push(
    `**Missing (${analysis.missingSkills.length}):** ${analysis.missingSkills.map((s) => s.name).join(', ') || 'None detected'}`,
  );
  lines.push('');
  lines.push(`## Academic Eligibility (${analysis.eligibility.status})`);
  lines.push(analysis.eligibility.summary);
  if (analysis.eligibility.criteria.length > 0) {
    lines.push('');
    lines.push(`| Criterion | Required | Candidate | Status |`);
    lines.push(`| --- | --- | --- | --- |`);
    for (const c of analysis.eligibility.criteria) {
      lines.push(`| ${c.label} | ${c.required} | ${c.candidateValue} | ${c.status} |`);
    }
  }
  lines.push('');
  lines.push(`## Section-by-Section Changes`);
  for (const ch of analysis.sectionChanges) {
    lines.push(`### [${ch.priority.toUpperCase()}] ${ch.section}: ${ch.title}`);
    lines.push(`- **Current:** ${ch.currentContent}`);
    lines.push(`- **Suggested:** ${ch.suggestedReplacement}`);
    lines.push(`- **Reason:** ${ch.reason}`);
    lines.push('');
  }
  lines.push(`## Project Recommendations`);
  for (const p of analysis.projectRecommendations) {
    lines.push(`### ${p.projectName} — **${p.action}** (${p.relevanceScore}/100)`);
    lines.push(p.reason);
    if (p.suggestedImprovements.length > 0) {
      lines.push(p.suggestedImprovements.map((s) => `- ${s}`).join('\n'));
    }
    if (p.suggestedReplacementIdea) {
      lines.push(`- **Replacement Idea (to build):** ${p.suggestedReplacementIdea}`);
    }
    lines.push('');
  }
  lines.push(`## Optimized Bullet Points`);
  for (const b of analysis.optimizedBullets) {
    lines.push(`- **[${b.priority.toUpperCase()}] ${b.section}**`);
    lines.push(`  - Original: ${b.originalBullet}`);
    lines.push(`  - Optimized: ${b.optimizedBullet}`);
    lines.push(`  - Why: ${b.rationale}`);
  }
  lines.push('');
  lines.push(`## Integrity Notes`);
  for (const n of analysis.integrityNotes) lines.push(`- ${n}`);
  if (analysis.latexResume.trim()) {
    lines.push('');
    lines.push(`## Overleaf LaTeX Resume`);
    lines.push('```latex');
    lines.push(analysis.latexResume);
    lines.push('```');
  }
  return lines.join('\n');
}

export function generateHtmlReport(analysis: AnalysisResult, resumeName: string): string {
  const scoreColor =
    analysis.overallScore >= 80
      ? '#10b981'
      : analysis.overallScore >= 60
        ? '#9333ea'
        : analysis.overallScore >= 40
          ? '#f59e0b'
          : '#f43f5e';

  const breakdownRows = [
    ['Technical Skills', analysis.breakdown.technicalSkills],
    ['Project Relevance', analysis.breakdown.projectRelevance],
    ['Experience', analysis.breakdown.experience],
    ['Education & Eligibility', analysis.breakdown.educationEligibility],
    ['Keywords', analysis.breakdown.keywords],
  ] as const;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Placement Copilot Report — ${escapeHtml(analysis.jobMeta.company)} ${escapeHtml(analysis.jobMeta.role)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0d0b14; color: #f4f3f8; margin: 0; padding: 32px; line-height: 1.5; }
  .wrap { max-width: 900px; margin: 0 auto; }
  .card { background: #161322; border: 1px solid #2b2440; border-radius: 14px; padding: 20px; margin-bottom: 18px; }
  h1 { margin: 0 0 6px; font-size: 24px; color: #d8b4fe; }
  h2 { margin: 0 0 12px; font-size: 16px; color: #e9d5ff; border-bottom: 1px solid #2b2440; padding-bottom: 8px; }
  .meta { color: #a79fc0; font-size: 13px; }
  .score { font-size: 44px; font-weight: 800; color: ${scoreColor}; }
  .chip { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; margin: 3px; font-weight: 600; }
  .green { background: rgba(16,185,129,.16); color: #6ee7b7; border: 1px solid rgba(16,185,129,.35); }
  .red { background: rgba(244,63,94,.16); color: #fda4af; border: 1px solid rgba(244,63,94,.35); }
  .bar-bg { background: #262038; height: 9px; border-radius: 999px; overflow: hidden; margin-top: 4px; }
  .bar-fill { background: linear-gradient(90deg,#7e22ce,#a855f7); height: 100%; border-radius: 999px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .diff-old { background: rgba(244,63,94,.08); border: 1px solid rgba(244,63,94,.25); padding: 10px; border-radius: 8px; font-size: 13px; }
  .diff-new { background: rgba(16,185,129,.08); border: 1px solid rgba(16,185,129,.25); padding: 10px; border-radius: 8px; font-size: 13px; }
  .badge { font-size: 10px; text-transform: uppercase; letter-spacing: .06em; padding: 2px 7px; border-radius: 4px; font-weight: 700; }
  .critical { background: rgba(244,63,94,.2); color: #fda4af; }
  .important { background: rgba(245,158,11,.2); color: #fcd34d; }
  .optional { background: rgba(168,85,247,.2); color: #d8b4fe; }
  pre { background: #09080f; padding: 14px; border-radius: 10px; overflow-x: auto; font-size: 12px; border: 1px solid #2b2440; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #2b2440; }
  @media print { body { background: #fff; color: #111; } .card { background: #fff; border-color: #ddd; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <h1>Placement Copilot — Resume Analysis Report</h1>
    <div class="meta">Resume: <strong>${escapeHtml(resumeName)}</strong> · ${escapeHtml(analysis.jobMeta.company)} — ${escapeHtml(analysis.jobMeta.role)} · ${escapeHtml(new Date(analysis.analyzedAt).toLocaleString())}</div>
    <div style="margin-top:14px; display:flex; align-items:center; gap:20px;">
      <div class="score">${analysis.overallScore}%</div>
      <div>
        <div style="font-weight:700; font-size:16px;">${escapeHtml(analysis.verdict)}</div>
        <div style="color:#c8c1dd; font-size:13px; margin-top:4px;">${escapeHtml(analysis.honestSummary)}</div>
      </div>
    </div>
  </div>

  <div class="card">
    <h2>Weighted Score Breakdown</h2>
    ${breakdownRows
      .map(
        ([label, b]) => `
      <div style="margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; font-size:13px;">
          <strong>${escapeHtml(label)} (${b.weight}%)</strong>
          <span>${b.score}/100 (+${b.weightedContribution} pts)</span>
        </div>
        <div class="bar-bg"><div class="bar-fill" style="width:${b.score}%"></div></div>
        <div class="meta" style="margin-top:4px;">${escapeHtml(b.explanation)}</div>
      </div>`,
      )
      .join('')}
  </div>

  <div class="card">
    <h2>Skills Gap</h2>
    <div style="margin-bottom:10px;">
      <div class="meta" style="margin-bottom:4px;">Matching Skills (${analysis.matchingSkills.length})</div>
      ${analysis.matchingSkills.map((s) => `<span class="chip green">${escapeHtml(s.name)}</span>`).join('') || '<span class="meta">None</span>'}
    </div>
    <div>
      <div class="meta" style="margin-bottom:4px;">Missing Skills (${analysis.missingSkills.length})</div>
      ${analysis.missingSkills.map((s) => `<span class="chip red">${escapeHtml(s.name)}</span>`).join('') || '<span class="meta">None</span>'}
    </div>
  </div>

  <div class="card">
    <h2>Academic Eligibility — ${escapeHtml(analysis.eligibility.status)}</h2>
    <p style="font-size:13px; margin-top:0;">${escapeHtml(analysis.eligibility.summary)}</p>
    ${
      analysis.eligibility.criteria.length
        ? `<table><thead><tr><th>Criterion</th><th>Required</th><th>Candidate</th><th>Status</th></tr></thead><tbody>${analysis.eligibility.criteria
            .map(
              (c) =>
                `<tr><td>${escapeHtml(c.label)}</td><td>${escapeHtml(c.required)}</td><td>${escapeHtml(c.candidateValue)}</td><td><strong>${escapeHtml(c.status)}</strong></td></tr>`,
            )
            .join('')}</tbody></table>`
        : ''
    }
  </div>

  <div class="card">
    <h2>Section-by-Section Changes</h2>
    ${analysis.sectionChanges
      .map(
        (ch) => `
      <div style="margin-bottom:16px;">
        <div style="margin-bottom:6px;"><span class="badge ${ch.priority}">${escapeHtml(ch.priority)}</span> <strong>${escapeHtml(ch.section)} — ${escapeHtml(ch.title)}</strong></div>
        <div class="grid">
          <div class="diff-old"><div class="meta" style="margin-bottom:4px;">Current</div>${escapeHtml(ch.currentContent)}</div>
          <div class="diff-new"><div class="meta" style="margin-bottom:4px;">Suggested</div>${escapeHtml(ch.suggestedReplacement)}</div>
        </div>
        <div class="meta" style="margin-top:5px;">Why: ${escapeHtml(ch.reason)}</div>
      </div>`,
      )
      .join('')}
  </div>

  <div class="card">
    <h2>Project Recommendations</h2>
    ${analysis.projectRecommendations
      .map(
        (p) => `
      <div style="margin-bottom:14px;">
        <div><strong>${escapeHtml(p.projectName)}</strong> — <span class="badge optional">${escapeHtml(p.action)}</span> (${p.relevanceScore}/100)</div>
        <div class="meta" style="margin:4px 0;">${escapeHtml(p.reason)}</div>
        ${p.suggestedReplacementIdea ? `<div style="font-size:12px; color:#d8b4fe;">Replacement idea (to build): ${escapeHtml(p.suggestedReplacementIdea)}</div>` : ''}
      </div>`,
      )
      .join('')}
  </div>

  <div class="card">
    <h2>Optimized Resume Bullets</h2>
    ${analysis.optimizedBullets
      .map(
        (b) => `
      <div style="margin-bottom:12px;">
        <div class="meta">${escapeHtml(b.section)} · <span class="badge ${b.priority}">${escapeHtml(b.priority)}</span></div>
        <div class="diff-old" style="margin:4px 0;">${escapeHtml(b.originalBullet)}</div>
        <div class="diff-new">${escapeHtml(b.optimizedBullet)}</div>
      </div>`,
      )
      .join('')}
  </div>

  ${
    analysis.latexResume.trim()
      ? `<div class="card"><h2>Overleaf LaTeX Resume</h2><pre>${escapeHtml(analysis.latexResume)}</pre></div>`
      : ''
  }
</div>
</body>
</html>`;
}

export function exportAnalysis(
  analysis: AnalysisResult,
  resumeName: string,
  format: 'html' | 'md' | 'json' | 'tex',
): void {
  const slug = sanitizeFileSlug(`${analysis.jobMeta.company}-${analysis.jobMeta.role}`);
  if (format === 'html') {
    downloadTextFile(
      generateHtmlReport(analysis, resumeName),
      `placement-copilot-${slug}.html`,
      'text/html;charset=utf-8',
    );
  } else if (format === 'md') {
    downloadTextFile(
      generateMarkdownReport(analysis, resumeName),
      `placement-copilot-${slug}.md`,
      'text/markdown;charset=utf-8',
    );
  } else if (format === 'json') {
    downloadTextFile(
      JSON.stringify({ resumeName, analysis }, null, 2),
      `placement-copilot-${slug}.json`,
      'application/json;charset=utf-8',
    );
  } else if (format === 'tex') {
    downloadTextFile(
      analysis.latexResume,
      `resume-${slug}.tex`,
      'application/x-tex;charset=utf-8',
    );
  }
}
