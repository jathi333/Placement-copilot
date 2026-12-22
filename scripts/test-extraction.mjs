import { createRequire } from 'module';
import { existsSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import assert from 'assert/strict';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

// Create require pointing at extension's node_modules
const extRequire = createRequire(resolve(root, 'extension/package.json'));

async function testPdfExtraction() {
  const pdfjsLib = await import(
    resolve(root, 'extension/node_modules/pdfjs-dist/legacy/build/pdf.mjs')
  );

  // Build a minimal valid 1-page PDF containing realistic resume text
  const contentStream = [
    'BT',
    '/F1 12 Tf',
    '50 750 Td',
    '(Aarav Sharma - B.Tech CSE AI and ML - CGPA 8.6) Tj',
    '0 -20 Td',
    '(Skills: Python, PyTorch, FastAPI, Docker, SQL, React) Tj',
    '0 -20 Td',
    '(Project: Placement Resume Analyzer using Transformers and NLP) Tj',
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${Buffer.byteLength(contentStream)} >> stream\n${contentStream}\nendstream endobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const doc = await pdfjsLib.getDocument({
    data: new Uint8Array(Buffer.from(pdf)),
    useSystemFonts: true,
    isEvalSupported: false,
  }).promise;
  assert.equal(doc.numPages, 1, 'Expected 1 PDF page');
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const extracted = content.items.map((it) => ('str' in it ? it.str : '')).join(' ');

  assert.match(extracted, /Aarav Sharma/i);
  assert.match(extracted, /PyTorch/i);
  assert.match(extracted, /CGPA 8\.6/i);
  console.log(`PASS [PDF.js]: Extracted ${extracted.length} chars from test PDF.`);
}

async function testDocxExtraction() {
  const mammoth = extRequire('mammoth');
  const JSZip = (await import('node:zlib')).default;
  void JSZip;

  // Build a minimal valid DOCX (ZIP store-method) using pure Node Buffer + CRC32
  function crc32(buf) {
    let c = ~0;
    for (let i = 0; i < buf.length; i += 1) {
      c ^= buf[i];
      for (let k = 0; k < 8; k += 1) {
        c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
      }
    }
    return (~c) >>> 0;
  }

  function buildZip(files) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const [name, dataStr] of Object.entries(files)) {
      const nameBuf = Buffer.from(name, 'utf8');
      const dataBuf = Buffer.from(dataStr, 'utf8');
      const crc = crc32(dataBuf);

      const local = Buffer.alloc(30 + nameBuf.length + dataBuf.length);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0, 6);
      local.writeUInt16LE(0, 8); // store
      local.writeUInt16LE(0, 10);
      local.writeUInt16LE(0, 12);
      local.writeUInt32LE(crc, 14);
      local.writeUInt32LE(dataBuf.length, 18);
      local.writeUInt32LE(dataBuf.length, 22);
      local.writeUInt16LE(nameBuf.length, 26);
      local.writeUInt16LE(0, 28);
      nameBuf.copy(local, 30);
      dataBuf.copy(local, 30 + nameBuf.length);
      locals.push(local);

      const central = Buffer.alloc(46 + nameBuf.length);
      central.writeUInt32LE(0x02014b50, 0);
      central.writeUInt16LE(20, 4);
      central.writeUInt16LE(20, 6);
      central.writeUInt16LE(0, 8);
      central.writeUInt16LE(0, 10);
      central.writeUInt16LE(0, 12);
      central.writeUInt16LE(0, 14);
      central.writeUInt32LE(crc, 16);
      central.writeUInt32LE(dataBuf.length, 20);
      central.writeUInt32LE(dataBuf.length, 24);
      central.writeUInt16LE(nameBuf.length, 28);
      central.writeUInt16LE(0, 30);
      central.writeUInt16LE(0, 32);
      central.writeUInt16LE(0, 34);
      central.writeUInt16LE(0, 36);
      central.writeUInt32LE(0, 38);
      central.writeUInt32LE(offset, 42);
      nameBuf.copy(central, 46);
      centrals.push(central);

      offset += local.length;
    }

    const centralBuf = Buffer.concat(centrals);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(Object.keys(files).length, 8);
    eocd.writeUInt16LE(Object.keys(files).length, 10);
    eocd.writeUInt32LE(centralBuf.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...locals, centralBuf, eocd]);
  }

  const docxBuf = buildZip({
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>',
    'word/document.xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:body>' +
      '<w:p><w:r><w:t>Priya Nair - Final Year B.Tech CSE (AI &amp; ML)</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t>Experience: ML Intern at Campus Labs - Built RAG pipeline using LangChain and ChromaDB</w:t></w:r></w:p>' +
      '</w:body></w:document>',
  });

  const result = await mammoth.extractRawText({ buffer: docxBuf });
  assert.match(result.value, /Priya Nair/i);
  assert.match(result.value, /LangChain/i);
  assert.match(result.value, /ChromaDB/i);
  console.log(`PASS [Mammoth.js]: Extracted ${result.value.trim().length} chars from test DOCX.`);
}

async function testJdExtractorLogic() {
  const extractorPath = resolve(root, 'extension/dist/content/jd-extractor.js');
  assert.ok(existsSync(extractorPath), 'Compiled content/jd-extractor.js must exist');
  const code = readFileSync(extractorPath, 'utf8');

  // Minimal DOM mock to run the compiled content script bundle
  const jsonLdScript = {
    textContent: JSON.stringify({
      '@type': 'JobPosting',
      title: 'Machine Learning Engineer Intern',
      hiringOrganization: { name: 'Acme AI' },
      jobLocation: { address: { addressLocality: 'Bengaluru' } },
      description:
        '<p>We are seeking a B.Tech CSE (AI &amp; ML) final-year student with strong Python, PyTorch, SQL, and Docker skills to build NLP pipelines and evaluate LLM systems in production.</p>',
      qualifications: '<p>Minimum 7.5 CGPA, zero active backlogs.</p>',
    }),
  };

  const vm = await import('node:vm');
  const context = {
    window: {
      location: { hostname: 'careers.acme.example', href: 'https://careers.acme.example/jobs/ml-intern' },
      getSelection: () => ({ toString: () => '' }),
    },
    document: {
      title: 'ML Intern - Acme AI',
      querySelectorAll: (sel) => (sel.includes('ld+json') ? [jsonLdScript] : []),
      querySelector: () => null,
      createElement: () => {
        let html = '';
        return {
          set innerHTML(v) {
            html = v.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
          },
          get innerText() {
            return html;
          },
          get textContent() {
            return html;
          },
        };
      },
      body: { innerText: '' },
    },
  };
  const extracted = vm.runInNewContext(code, context);
  assert.ok(extracted && typeof extracted === 'object', 'JD extractor must return an object');
  assert.equal(extracted.source, 'json-ld');
  assert.equal(extracted.title, 'Machine Learning Engineer Intern');
  assert.equal(extracted.company, 'Acme AI');
  assert.equal(extracted.location, 'Bengaluru');
  assert.match(extracted.text, /PyTorch/);
  console.log(`PASS [JD Extractor]: Extracted "${extracted.title}" @ "${extracted.company}" (${extracted.source}).`);
}

async function testWeightedScoringMath() {
  const validatorPath = resolve(root, 'server/dist/validator.js');
  assert.ok(existsSync(validatorPath), 'Compiled server/dist/validator.js must exist');
  const { normalizeAnalysisResult, geminiAnalysisSchema } = await import(validatorPath);

  const sample = geminiAnalysisSchema.parse({
    verdict: 'Moderate Match',
    honestSummary: 'Unit test payload verifying weighted score computation.',
    breakdown: {
      technicalSkills: { score: 80 }, // 28.0
      projectRelevance: { score: 60 }, // 15.0
      experience: { score: 40 }, // 6.0
      educationEligibility: { score: 100 }, // 15.0
      keywords: { score: 50 }, // 5.0 -> total 69
    },
    eligibility: { status: 'ELIGIBLE', summary: 'Meets criteria' },
  });

  const normalized = normalizeAnalysisResult(sample, 'unit-test');
  assert.equal(normalized.overallScore, 69, 'Weighted score must equal round(28+15+6+15+5)=69');
  assert.equal(normalized.breakdown.technicalSkills.weightedContribution, 28);
  assert.equal(normalized.breakdown.projectRelevance.weightedContribution, 15);
  assert.equal(normalized.breakdown.experience.weightedContribution, 6);
  assert.equal(normalized.breakdown.educationEligibility.weightedContribution, 15);
  assert.equal(normalized.breakdown.keywords.weightedContribution, 5);
  console.log('PASS [Scoring Math]: Exact weights 35/25/15/15/10 verified (overall=69).');
}

(async () => {
  try {
    await testPdfExtraction();
    await testDocxExtraction();
    await testJdExtractorLogic();
    await testWeightedScoringMath();
    console.log('\nALL AUTOMATED TESTS PASSED ✓');
  } catch (err) {
    console.error('\nTEST FAILED:', err);
    process.exit(1);
  }
})();
