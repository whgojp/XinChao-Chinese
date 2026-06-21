import { LearningStatus } from "../../types/learning";
import { localizedText, PronunciationLang, SoundChangeRule } from "../../types/pronunciation";
import { pronunciationMessages, pronunciationStatusLabels } from "../../i18n/pronunciation";
import { PracticeActions } from "./PracticeActions";
import { ShadowingPracticePanel } from "./ShadowingPracticePanel";

export function SoundChangeRuleDetail({ rule, lang, status, onSetStatus }: { rule: SoundChangeRule; lang: PronunciationLang; status: LearningStatus; onSetStatus: (status: LearningStatus) => void }) {
  const t = pronunciationMessages[lang];

  return (
    <aside className="confusing-detail">
      <div className="confusing-detail-title">
        <div>
          <div>
            <h3>{localizedText(rule.title, lang)}</h3>
            <div className="detail-inline-meta">
              <span>{localizedText(rule.categoryLabel, lang)}</span>
              <span className={rule.priority === "P0" ? "priority-hot" : ""}>{rule.priority}</span>
            </div>
          </div>
          <span className={`confusing-status ${status}`}>{pronunciationStatusLabels[lang][status]}</span>
        </div>
      </div>

      <section className="detail-block">
        <strong>{t.rule}</strong>
        <p>{localizedText(rule.rule, lang)}</p>
      </section>

      <section className="detail-block">
        <strong>{t.examples}</strong>
        <div className="sound-change-examples">
          {rule.examples.map((example) => (
            <div className="sound-change-example" key={`${example.word}-${example.writtenPinyin}`}>
              <strong>{example.word}</strong>
              <div><span>{t.writtenPinyin}</span><b>{example.writtenPinyin}</b></div>
              <div><span>{t.spokenPronunciation}</span><b>{example.spokenPinyin}</b></div>
              {example.translation && <small>{localizedText(example.translation, lang)}</small>}
            </div>
          ))}
        </div>
      </section>

      <ShadowingPracticePanel lang={lang} />

      <section className="detail-block">
        <strong>{t.practiceTasks}</strong>
        <ul className="practice-task-list">
          {rule.practiceTasks.map((task) => <li key={localizedText(task, "zh")}>{localizedText(task, lang)}</li>)}
        </ul>
      </section>

      <PracticeActions lang={lang} onSetStatus={onSetStatus} />
    </aside>
  );
}
