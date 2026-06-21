import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const hskDir = path.join(root, "public/data/hsk-dictionary");
const rawDir = path.join(root, "data/raw");
const outDir = path.join(root, "public/data/hsk-enrichment");

const levelFiles = ["一级.json", "二级.json", "三级.json", "四级.json", "五级.json", "六级.json", "高等.json"];
const strokeDataDirs = [
  path.join(rawDir, "hanzi-writer-data"),
  path.join(rawDir, "hanzi-writer-data", "package"),
  path.join(rawDir, "package"),
];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function normalizeText(text = "") {
  return String(text)
    .replace(/[·・\s∥]/g, "")
    .replace(/[（）()]/g, "")
    .replace(/[\[\]{}]/g, "")
    .trim();
}

function normalizePinyin(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ü/g, "u:")
    .replace(/v/g, "u:")
    .replace(/[0-5]/g, "")
    .replace(/[·・\s∥\-()（）]/g, "")
    .trim();
}

function hanziLength(text = "") {
  return Array.from(String(text)).filter((char) => /\p{Script=Han}/u.test(char)).length;
}

function entryCandidates(entry) {
  const candidates = new Set();
  const source = String(entry.entry || "");
  const add = (value) => {
    const clean = normalizeText(value);
    if (clean) candidates.add(clean);
  };
  add(entry.cleanEntry);
  source.split("∣").forEach((part) => {
    add(part);
    add(part.replace(/（.*?）|\(.*?\)/g, ""));
    const inside = part.match(/（(.+?)）|\((.+?)\)/);
    if (inside) add(inside[1] || inside[2]);
  });
  return Array.from(candidates).sort((a, b) => a.length - b.length);
}

function parseCedictLine(line) {
  if (!line || line.startsWith("#")) return null;
  const match = line.match(/^(\S+)\s+(\S+)\s+\[(.+?)\]\s+\/(.+)\/$/);
  if (!match) return null;
  const [, traditional, simplified, pinyinNumbered, glossText] = match;
  const glosses = glossText.split("/").map((item) => item.trim()).filter(Boolean);
  const classifiers = [];
  const definitions = [];
  for (const gloss of glosses) {
    if (/^CL:/.test(gloss)) classifiers.push(gloss.replace(/^CL:/, ""));
    else definitions.push(gloss);
  }
  return { traditional, simplified, pinyinNumbered, definitions, classifiers };
}

function loadCedict() {
  const gzPath = path.join(rawDir, "cedict_ts.u8.gz");
  const txtPath = path.join(rawDir, "cedict_ts.u8");
  const text = fs.existsSync(gzPath)
    ? zlib.gunzipSync(fs.readFileSync(gzPath)).toString("utf8")
    : fs.readFileSync(txtPath, "utf8");
  const bySimplified = new Map();
  text.split(/\r?\n/).forEach((line) => {
    const parsed = parseCedictLine(line);
    if (!parsed) return;
    const key = normalizeText(parsed.simplified);
    if (!key) return;
    const list = bySimplified.get(key) || [];
    list.push(parsed);
    bySimplified.set(key, list);
  });
  return bySimplified;
}

function chooseCedict(entry, candidates, cedictBySimplified) {
  const normalizedEntryPinyin = normalizePinyin(entry.pinyin);
  for (const candidate of candidates) {
    const matches = cedictBySimplified.get(candidate) || [];
    if (!matches.length) continue;
    const exact = matches.find((item) => normalizePinyin(item.pinyinNumbered) === normalizedEntryPinyin);
    return exact || matches[0];
  }
  return null;
}

function loadHskExamples() {
  const byWord = new Map();
  for (let level = 1; level <= 6; level += 1) {
    const file = path.join(rawDir, `hsk-vocabulary-level-${level}.json`);
    if (!fs.existsSync(file)) continue;
    const items = readJson(file);
    items.forEach((item) => {
      const key = normalizeText(item.hanzi);
      if (!key) return;
      const current = byWord.get(key) || { translations: [], examples: [] };
      if (Array.isArray(item.translations)) current.translations.push(...item.translations.filter(Boolean));
      if (Array.isArray(item.examples)) {
        current.examples.push(...item.examples
          .filter((example) => example?.zh && example?.en)
          .map((example) => ({ zh: example.zh, pinyin: example.pinyin || "", en: example.en })));
      }
      byWord.set(key, current);
    });
  }
  return byWord;
}

function loadExampleSentences() {
  const file = path.join(rawDir, "chinese-example-sentences.tsv");
  const byWord = new Map();
  if (!fs.existsSync(file)) return byWord;
  const rows = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const examples = [];
  rows.forEach((row) => {
    if (!row.trim()) return;
    const [, simplified, , pinyin, english] = row.split("\t");
    if (!simplified || !english) return;
    const clean = normalizeText(simplified);
    const length = hanziLength(clean);
    if (length < 6 || length > 32) return;
    if (/[A-Za-z]/.test(simplified)) return;
    examples.push({ zh: simplified, clean, pinyin: pinyin || "", en: english });
  });
  examples.sort((a, b) => hanziLength(a.clean) - hanziLength(b.clean));
  return {
    findForWord(word) {
      const key = normalizeText(word);
      if (!key || key.length < 2) return [];
      if (byWord.has(key)) return byWord.get(key);
      const found = [];
      const seen = new Set();
      for (const example of examples) {
        if (!example.clean.includes(key)) continue;
        if (seen.has(example.clean)) continue;
        seen.add(example.clean);
        found.push({ zh: example.zh, pinyin: example.pinyin, en: example.en });
        if (found.length >= 3) break;
      }
      byWord.set(key, found);
      return found;
    },
  };
}

function loadHanziData() {
  const file = path.join(rawDir, "makemeahanzi-dictionary.txt");
  const byCharacter = new Map();
  if (!fs.existsSync(file)) return byCharacter;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line) => {
    if (!line.trim()) return;
    try {
      const item = JSON.parse(line);
      if (item.character) {
        byCharacter.set(item.character, {
          definition: item.definition || "",
          radical: item.radical || "",
          decomposition: item.decomposition || "",
        });
      }
    } catch {
      // Skip malformed source lines.
    }
  });
  return byCharacter;
}

function inferStructure(decomposition = "") {
  if (decomposition.includes("⿰")) return "左右";
  if (decomposition.includes("⿱")) return "上下";
  if (decomposition.includes("⿲")) return "左中右";
  if (decomposition.includes("⿳")) return "上中下";
  if (/[⿴⿵⿶⿷⿸⿹⿺]/.test(decomposition)) return "包围";
  if (decomposition.includes("⿻")) return "穿插";
  return "";
}

function extractComponents(decomposition = "", character = "") {
  return Array.from(new Set(Array.from(decomposition)
    .filter((char) => /\p{Script=Han}/u.test(char) && char !== character)))
    .slice(0, 12);
}

function loadLocalStrokeCount(character) {
  for (const dir of strokeDataDirs) {
    const file = path.join(dir, `${character}.json`);
    if (!fs.existsSync(file)) continue;
    try {
      const data = readJson(file);
      return Array.isArray(data.strokes) ? data.strokes.length : null;
    } catch {
      return null;
    }
  }
  return undefined;
}

function loadStrokeCounts(characters) {
  const file = path.join(rawDir, "hanzi-writer-strokes.json");
  const current = fs.existsSync(file) ? readJson(file) : {};
  let loaded = 0;
  let missing = 0;
  characters.forEach((character) => {
    if (typeof current[character] === "number") return;
    const count = loadLocalStrokeCount(character);
    if (typeof count === "number") {
      current[character] = count;
      loaded += 1;
      return;
    }
    if (count === null) current[character] = null;
    missing += 1;
  });
  fs.writeFileSync(file, `${JSON.stringify(current, null, 2)}\n`);
  if (loaded) console.log(`Loaded ${loaded} stroke counts from local hanzi-writer-data.`);
  if (missing) {
    console.log(`Missing local stroke data for ${missing} characters. Put hanzi-writer-data JSON files under data/raw/hanzi-writer-data/ to fill them.`);
  }
  return current;
}

function unique(values, limit = 8) {
  return Array.from(new Set(values.map((item) => String(item).trim()).filter(Boolean))).slice(0, limit);
}

function uniqueExamples(values, limit = 3) {
  const seen = new Set();
  const result = [];
  values.forEach((example) => {
    if (!example?.zh || !example?.en) return;
    const key = normalizeText(example.zh);
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push(example);
  });
  return result.slice(0, limit);
}

function main() {
  const entries = levelFiles.flatMap((file) => readJson(path.join(hskDir, file)));
  const cedictBySimplified = loadCedict();
  const hskExamples = loadHskExamples();
  const fallbackExamples = loadExampleSentences();
  const hanziData = loadHanziData();
  const characterSet = Array.from(new Set(entries.filter((entry) => entry.type === "character").map((entry) => entry.cleanEntry)));
  const strokeCounts = loadStrokeCounts(characterSet);
  const enrichment = {};
  let definitionCount = 0;
  let exampleCount = 0;
  let hanziCount = 0;

  entries.forEach((entry) => {
    const candidates = entryCandidates(entry);
    const cedict = chooseCedict(entry, candidates, cedictBySimplified);
    const hsk = candidates.map((candidate) => hskExamples.get(candidate)).find(Boolean);
    const hanzi = entry.type === "character" ? hanziData.get(entry.cleanEntry) : null;
    const data = {};
    if (cedict) {
      data.english = unique(cedict.definitions, 6);
      data.traditional = cedict.traditional !== entry.cleanEntry ? cedict.traditional : "";
      data.classifiers = unique(cedict.classifiers, 4);
    }
    if ((!data.english || !data.english.length) && hsk?.translations?.length) {
      data.english = unique(hsk.translations, 6);
    }
    if (hsk?.examples?.length) {
      data.examples = hsk.examples.slice(0, 3);
    }
    if (entry.type === "word" && (!data.examples || data.examples.length < 3)) {
      const fallback = candidates.flatMap((candidate) => fallbackExamples.findForWord?.(candidate) || []);
      data.examples = uniqueExamples([...(data.examples || []), ...fallback], 3);
    }
    if (hanzi) {
      data.radical = hanzi.radical;
      data.decomposition = hanzi.decomposition;
      data.structure = inferStructure(hanzi.decomposition);
      data.components = extractComponents(hanzi.decomposition, entry.cleanEntry);
      data.strokeCount = strokeCounts[entry.cleanEntry] || undefined;
      if (hanzi.definition && (!data.english || !data.english.length)) data.english = [hanzi.definition];
    }
    if (data.english?.length || data.examples?.length || data.radical || data.decomposition || data.strokeCount) {
      enrichment[entry.id] = data;
      if (data.english?.length) definitionCount += 1;
      if (data.examples?.length) exampleCount += 1;
      if (data.radical || data.decomposition || data.strokeCount) hanziCount += 1;
    }
  });

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.json"), `${JSON.stringify({ generatedAt: new Date().toISOString(), count: Object.keys(enrichment).length, definitionCount, exampleCount, hanziCount, entries: enrichment })}\n`);
  console.log(`Generated enrichment for ${Object.keys(enrichment).length}/${entries.length} entries`);
  console.log(`Definitions: ${definitionCount}, examples: ${exampleCount}, hanzi glyph records: ${hanziCount}`);
}

main();
