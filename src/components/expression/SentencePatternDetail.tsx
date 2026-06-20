import { BookOpen, CheckCircle2, Flag } from "lucide-react";
import { SentencePattern, GrammarNote, ScenarioLesson } from "../../types/expression";
import { LearningStatus } from "../../types/learning";
import { RelatedLinks } from "./RelatedLinks";
import { SubstitutionPractice } from "./SubstitutionPractice";

export function SentencePatternDetail({
  pattern,
  grammarNotes,
  lessons,
  status,
  statusLabel,
  onSetStatus,
  onOpenGrammar,
  onOpenLesson,
}: {
  pattern: SentencePattern;
  grammarNotes: GrammarNote[];
  lessons: ScenarioLesson[];
  status: LearningStatus;
  statusLabel: string;
  onSetStatus: (status: LearningStatus) => void;
  onOpenGrammar: (id: string) => void;
  onOpenLesson: (id: string) => void;
}) {
  const relatedGrammar = grammarNotes.filter((note) => pattern.relatedGrammarIds.includes(note.id)).map((note) => ({ id: note.id, title: note.title, meta: note.structure }));
  const relatedLessons = lessons.filter((lesson) => pattern.relatedLessonIds.includes(lesson.id)).map((lesson) => ({ id: lesson.id, title: lesson.title, meta: lesson.scenario }));

  return (
    <aside className="learning-detail expression-detail">
      <div className="character-detail-head">
        <div>
          <span className="panel-kicker">句型模板</span>
          <h3>{pattern.title}</h3>
          <p><strong>{pattern.pattern}</strong></p>
        </div>
        <span className={`status-pill ${status === "difficult" ? "hard" : status}`}>{statusLabel}</span>
      </div>
      <div className="focus-list">
        <p><strong>功能</strong>{pattern.function}</p>
        <p><strong>结构拆解</strong>{pattern.structure}</p>
      </div>
      <div className="focus-list">
        {pattern.examples.map((example) => <p key={example.sentence}><strong>{example.sentence}</strong>{example.pinyin}<br />{example.translation}</p>)}
      </div>
      <SubstitutionPractice prompt={pattern.practicePrompt} words={pattern.substitutionWords} />
      <RelatedLinks title="关联语法点" items={relatedGrammar} onSelect={onOpenGrammar} />
      <RelatedLinks title="关联课文" items={relatedLessons} onSelect={onOpenLesson} />
      <div className="detail-action-grid detail-status-grid">
        <button type="button" onClick={() => onSetStatus("mastered")}><CheckCircle2 size={16} />已掌握</button>
        <button type="button" onClick={() => onSetStatus("difficult")}><Flag size={16} />易错</button>
      </div>
      <button className="secondary-learning-action" type="button" onClick={() => onSetStatus("learning")}><BookOpen size={16} />恢复学习中</button>
    </aside>
  );
}
