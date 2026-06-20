import { BookOpen, CheckCircle2, Flag } from "lucide-react";
import { GrammarNote, ScenarioLesson, SentencePattern } from "../../types/expression";
import { LearningStatus } from "../../types/learning";
import { RelatedLinks } from "./RelatedLinks";

export function GrammarNoteDetail({
  note,
  patterns,
  lessons,
  status,
  statusLabel,
  onSetStatus,
  onOpenPattern,
  onOpenLesson,
}: {
  note: GrammarNote;
  patterns: SentencePattern[];
  lessons: ScenarioLesson[];
  status: LearningStatus;
  statusLabel: string;
  onSetStatus: (status: LearningStatus) => void;
  onOpenPattern: (id: string) => void;
  onOpenLesson: (id: string) => void;
}) {
  const relatedPatterns = patterns.filter((pattern) => note.relatedPatternIds.includes(pattern.id)).map((pattern) => ({ id: pattern.id, title: pattern.title, meta: pattern.pattern }));
  const relatedLessons = lessons.filter((lesson) => note.relatedLessonIds.includes(lesson.id)).map((lesson) => ({ id: lesson.id, title: lesson.title, meta: lesson.scenario }));

  return (
    <aside className="learning-detail expression-detail">
      <div className="character-detail-head">
        <div>
          <span className="panel-kicker">语法点</span>
          <h3>{note.title}</h3>
          <p><strong>{note.structure}</strong></p>
        </div>
        <span className={`status-pill ${status === "difficult" ? "hard" : status}`}>{statusLabel}</span>
      </div>
      <div className="focus-list">
        <p><strong>用法说明</strong>{note.explanation}</p>
        <p><strong>结构公式</strong>{note.structure}</p>
      </div>
      <div className="focus-list">
        {note.examples.map((example) => <p key={example.sentence}><strong>{example.sentence}</strong>{example.pinyin}<br />{example.translation}</p>)}
      </div>
      <div className="focus-list">
        {note.commonMistakes.map((mistake) => <p key={mistake.wrong}><strong>常见错误</strong>错误：{mistake.wrong}<br />正确：{mistake.correct}<br />{mistake.note}</p>)}
      </div>
      <RelatedLinks title="关联句型" items={relatedPatterns} onSelect={onOpenPattern} />
      <RelatedLinks title="关联课文" items={relatedLessons} onSelect={onOpenLesson} />
      <div className="detail-action-grid detail-status-grid">
        <button type="button" onClick={() => onSetStatus("mastered")}><CheckCircle2 size={16} />已掌握</button>
        <button type="button" onClick={() => onSetStatus("difficult")}><Flag size={16} />易错</button>
      </div>
      <button className="secondary-learning-action" type="button" onClick={() => onSetStatus("learning")}><BookOpen size={16} />恢复学习中</button>
    </aside>
  );
}
