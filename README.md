# XinChao Chinese

[中文](README.zh-CN.md) | [Tiếng Việt](README.vi.md)

XinChao Chinese is an entry-level Mandarin learning app for pronunciation, characters, expression, and review. It is designed as a practical study workspace rather than a content-only reference page.

## Learning Paths

**Pronunciation**

- Basic pinyin sounds
- Pinyin combinations
- Confusing-sound training

**Characters**

- Character basics
- Stroke-order practice
- Character word-building

**Expression**

- Sentence patterns
- High-frequency vocabulary
- Short phrases and lessons

**Review**

- Mistake book
- Learning progress

## Features

- Interactive pinyin alphabet for 23 initials and 24 finals.
- Full pinyin combination table with 418 valid Mandarin syllables.
- Local pronunciation audio matched from open-source pinyin audio resources.
- Confusing-sound training with minimal-pair drills, listening UI, shadowing UI, and learning status controls.
- HSK dictionary data split by level for fast loading and complete browsing.
- Character learning with pinyin, meanings, example words, and stroke-order practice.
- Expression modules for sentence patterns, grammar notes, and scenario lessons.
- Local progress tracking with `new`, `learning`, `difficult`, and `mastered` states.
- Docker + nginx production deployment.

## MVP Scope

- No user account system yet.
- No backend or cloud sync yet.
- Learning status is stored in browser `localStorage`.
- Listening and shadowing panels currently provide training flow UI; speech recognition/scoring can be added later.
- HSK dictionary JSON files are kept outside the JS bundle under `public/data/hsk-dictionary`.
- HSK enrichment data is generated as a static subset under `public/data/hsk-enrichment`.

## Tech Stack

- React
- TypeScript
- Vite
- Hanzi Writer
- nginx
- Docker

## Run Locally

```bash
npm install
npm run dev
```

Default local dev URL:

```text
http://localhost:5174/
```

## Build

```bash
npm run build
```

## Data Enrichment

The HSK detail panels can display extra fields generated from local static resources, including English definitions, stroke counts, radicals, structure, components, classifiers, and examples.

Raw data files live in `data/raw`. The browser loads the generated HSK subset from `public/data/hsk-enrichment/index.json`, so the full dictionaries are not bundled into the JavaScript chunk.

Regenerate the enrichment index after updating raw data:

```bash
npm run build:enrichment
```

## Docker Deployment

```bash
docker compose up -d --build
```

Default Docker URL:

```text
http://localhost:8080/
```

## License

This project currently does not declare a license. Add one before redistributing or accepting external contributions.
