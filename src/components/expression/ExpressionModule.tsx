import { useEffect, useMemo, useState } from "react";
import { grammarNotes } from "../../data/grammarNotes";
import { scenarioLessons } from "../../data/scenarioLessons";
import { sentencePatterns } from "../../data/sentencePatterns";
import { LearningRecord, LearningStatus } from "../../types/learning";
import { ExpressionLang, ExpressionTab, ExpressionTabs } from "./ExpressionTabs";
import { GrammarNoteCard } from "./GrammarNoteCard";
import { GrammarNoteDetail } from "./GrammarNoteDetail";
import { ScenarioLessonCard } from "./ScenarioLessonCard";
import { ScenarioLessonReader } from "./ScenarioLessonReader";
import { SentencePatternCard } from "./SentencePatternCard";
import { SentencePatternDetail } from "./SentencePatternDetail";

type ExpressionSection = "patterns" | "grammar" | "lessons";

const statusLabels: Record<LearningStatus, Record<ExpressionLang, string>> = {
  new: { zh: "新内容", en: "New", vi: "Mới" },
  learning: { zh: "学习中", en: "Learning", vi: "Đang học" },
  mastered: { zh: "已掌握", en: "Mastered", vi: "Đã thuộc" },
  difficult: { zh: "易错", en: "Difficult", vi: "Dễ sai" },
};

function statusFromRecord(record: LearningRecord | undefined, fallback: LearningStatus) {
  return record?.status || fallback;
}

function matchesQuery(values: string[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return values.join(" ").toLowerCase().includes(normalized);
}

export function ExpressionModule({
  lang,
  initialSection,
  query,
  learningStore,
  onSetStatus,
}: {
  lang: ExpressionLang;
  initialSection: ExpressionSection;
  query: string;
  learningStore: Record<string, LearningRecord>;
  onSetStatus: (key: string, status: LearningStatus) => void;
}) {
  const [activeTab, setActiveTab] = useState<ExpressionTab>(initialSection);
  const [selectedPatternId, setSelectedPatternId] = useState(sentencePatterns[0].id);
  const [selectedGrammarId, setSelectedGrammarId] = useState(grammarNotes[0].id);
  const [selectedLessonId, setSelectedLessonId] = useState(scenarioLessons[0].id);

  useEffect(() => {
    setActiveTab(initialSection);
  }, [initialSection]);

  const filteredPatterns = useMemo(
    () => sentencePatterns.filter((pattern) => matchesQuery([pattern.title, pattern.pattern, pattern.function, pattern.structure], query)),
    [query],
  );
  const filteredGrammar = useMemo(
    () => grammarNotes.filter((note) => matchesQuery([note.title, note.explanation, note.structure], query)),
    [query],
  );
  const filteredLessons = useMemo(
    () => scenarioLessons.filter((lesson) => matchesQuery([lesson.title, lesson.scenario, lesson.goal], query)),
    [query],
  );

  const activePattern = sentencePatterns.find((pattern) => pattern.id === selectedPatternId) || filteredPatterns[0] || sentencePatterns[0];
  const activeGrammar = grammarNotes.find((note) => note.id === selectedGrammarId) || filteredGrammar[0] || grammarNotes[0];
  const activeLesson = scenarioLessons.find((lesson) => lesson.id === selectedLessonId) || filteredLessons[0] || scenarioLessons[0];

  function openPattern(id: string) {
    setSelectedPatternId(id);
    setActiveTab("patterns");
  }

  function openGrammar(id: string) {
    setSelectedGrammarId(id);
    setActiveTab("grammar");
  }

  function openLesson(id: string) {
    setSelectedLessonId(id);
    setActiveTab("lessons");
  }

  const patternStatus = statusFromRecord(learningStore[`expression-pattern:${activePattern.id}`], activePattern.status);
  const grammarStatus = statusFromRecord(learningStore[`expression-grammar:${activeGrammar.id}`], activeGrammar.status);
  const lessonStatus = statusFromRecord(learningStore[`expression-lesson:${activeLesson.id}`], activeLesson.status);

  return (
    <section className="learning-page expression-page">
      <ExpressionTabs lang={lang} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "patterns" && (
        <div className="learning-layout">
          <div className="learning-list">
            {filteredPatterns.map((pattern) => {
              const status = statusFromRecord(learningStore[`expression-pattern:${pattern.id}`], pattern.status);
              return (
                <SentencePatternCard
                  key={pattern.id}
                  pattern={pattern}
                  active={activePattern.id === pattern.id}
                  status={status}
                  statusLabel={statusLabels[status][lang]}
                  onSelect={() => setSelectedPatternId(pattern.id)}
                />
              );
            })}
          </div>
          <SentencePatternDetail
            pattern={activePattern}
            grammarNotes={grammarNotes}
            lessons={scenarioLessons}
            status={patternStatus}
            statusLabel={statusLabels[patternStatus][lang]}
            onSetStatus={(status) => onSetStatus(`expression-pattern:${activePattern.id}`, status)}
            onOpenGrammar={openGrammar}
            onOpenLesson={openLesson}
          />
        </div>
      )}

      {activeTab === "grammar" && (
        <div className="learning-layout">
          <div className="learning-list">
            {filteredGrammar.map((note) => {
              const status = statusFromRecord(learningStore[`expression-grammar:${note.id}`], note.status);
              return (
                <GrammarNoteCard
                  key={note.id}
                  note={note}
                  active={activeGrammar.id === note.id}
                  status={status}
                  statusLabel={statusLabels[status][lang]}
                  onSelect={() => setSelectedGrammarId(note.id)}
                />
              );
            })}
          </div>
          <GrammarNoteDetail
            note={activeGrammar}
            patterns={sentencePatterns}
            lessons={scenarioLessons}
            status={grammarStatus}
            statusLabel={statusLabels[grammarStatus][lang]}
            onSetStatus={(status) => onSetStatus(`expression-grammar:${activeGrammar.id}`, status)}
            onOpenPattern={openPattern}
            onOpenLesson={openLesson}
          />
        </div>
      )}

      {activeTab === "lessons" && (
        <div className="learning-layout">
          <div className="learning-list">
            {filteredLessons.map((lesson) => {
              const status = statusFromRecord(learningStore[`expression-lesson:${lesson.id}`], lesson.status);
              return (
                <ScenarioLessonCard
                  key={lesson.id}
                  lesson={lesson}
                  active={activeLesson.id === lesson.id}
                  status={status}
                  statusLabel={statusLabels[status][lang]}
                  onSelect={() => setSelectedLessonId(lesson.id)}
                />
              );
            })}
          </div>
          <ScenarioLessonReader
            lesson={activeLesson}
            patterns={sentencePatterns}
            grammarNotes={grammarNotes}
            status={lessonStatus}
            statusLabel={statusLabels[lessonStatus][lang]}
            onSetStatus={(status) => onSetStatus(`expression-lesson:${activeLesson.id}`, status)}
            onOpenPattern={openPattern}
            onOpenGrammar={openGrammar}
          />
        </div>
      )}
    </section>
  );
}
