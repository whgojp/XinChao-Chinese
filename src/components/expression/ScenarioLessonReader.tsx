import { BookOpen, CheckCircle2, Flag } from "lucide-react";
import { GrammarNote, ScenarioLesson, SentencePattern } from "../../types/expression";
import { LearningStatus } from "../../types/learning";
import { RelatedLinks } from "./RelatedLinks";

export function ScenarioLessonReader({
  lesson,
  patterns,
  grammarNotes,
  status,
  statusLabel,
  onSetStatus,
  onOpenPattern,
  onOpenGrammar,
}: {
  lesson: ScenarioLesson;
  patterns: SentencePattern[];
  grammarNotes: GrammarNote[];
  status: LearningStatus;
  statusLabel: string;
  onSetStatus: (status: LearningStatus) => void;
  onOpenPattern: (id: string) => void;
  onOpenGrammar: (id: string) => void;
}) {
  const relatedPatterns = patterns.filter((pattern) => lesson.patternIds.includes(pattern.id)).map((pattern) => ({ id: pattern.id, title: pattern.title, meta: pattern.pattern }));
  const relatedGrammar = grammarNotes.filter((note) => lesson.grammarIds.includes(note.id)).map((note) => ({ id: note.id, title: note.title, meta: note.structure }));

  return (
    <aside className="learning-detail expression-detail">
      <div className="character-detail-head">
        <div>
          <span className="panel-kicker">场景课文</span>
          <h3>{lesson.title}</h3>
          <p><strong>{lesson.goal}</strong></p>
        </div>
        <span className={`status-pill ${status === "difficult" ? "hard" : status}`}>{statusLabel}</span>
      </div>
      <div className="focus-list">
        <p><strong>场景</strong>{lesson.scenario}</p>
        <p><strong>等级</strong>{lesson.level === "beginner" ? "入门" : "初级"}</p>
      </div>
      <div className="dialogue-list">
        {lesson.dialogue.map((line, index) => (
          <div className="dialogue-line" key={`${line.speaker}-${index}`}>
            <strong>{line.speaker}</strong>
            <p>{line.sentence}</p>
            <span>{line.pinyin}</span>
            <small>{line.translation}</small>
          </div>
        ))}
      </div>
      <div className="compact-section">
        <div className="compact-section-title">
          <strong>重点词汇</strong>
          <span>{lesson.vocabulary.length}</span>
        </div>
        <div className="practice-list">
          {lesson.vocabulary.map((item) => <button key={item.word} type="button">{item.word} · {item.pinyin} · {item.translation}</button>)}
        </div>
      </div>
      <RelatedLinks title="关联句型" items={relatedPatterns} onSelect={onOpenPattern} />
      <RelatedLinks title="关联语法点" items={relatedGrammar} onSelect={onOpenGrammar} />
      <div className="compact-section">
        <div className="compact-section-title">
          <strong>练习任务</strong>
          <span>{lesson.practiceTasks.length}</span>
        </div>
        <div className="lesson-action-grid">
          {lesson.practiceTasks.map((task) => <button key={task} type="button">{task}</button>)}
        </div>
      </div>
      <div className="detail-action-grid detail-status-grid">
        <button type="button" onClick={() => onSetStatus("mastered")}><CheckCircle2 size={16} />已掌握</button>
        <button type="button" onClick={() => onSetStatus("difficult")}><Flag size={16} />易错</button>
      </div>
      <button className="secondary-learning-action" type="button" onClick={() => onSetStatus("learning")}><BookOpen size={16} />恢复学习中</button>
    </aside>
  );
}
