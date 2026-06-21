import { ConfusingSoundGroup, localizedText, MinimalPair, PronunciationLang } from "../../types/pronunciation";
import { LearningStatus } from "../../types/learning";
import { pronunciationMessages, pronunciationStatusLabels } from "../../i18n/pronunciation";
import { ListeningPracticePanel } from "./ListeningPracticePanel";
import { MinimalPairList } from "./MinimalPairList";
import { PracticeActions } from "./PracticeActions";
import { ShadowingPracticePanel } from "./ShadowingPracticePanel";

export function SimilarSoundDetail({ group, lang, status, onSetStatus, onPlayPair }: { group: ConfusingSoundGroup; lang: PronunciationLang; status: LearningStatus; onSetStatus: (status: LearningStatus) => void; onPlayPair?: (pair: MinimalPair) => void }) {
  const t = pronunciationMessages[lang];

  return (
    <aside className="confusing-detail">
      <div className="confusing-detail-title">
        <div>
          <div>
            <h3>{group.title}</h3>
            <div className="detail-inline-meta">
              <span>{localizedText(group.categoryLabel, lang)}</span>
              <span className={group.priority === "P0" ? "priority-hot" : ""}>{group.priority}</span>
            </div>
          </div>
          <span className={`confusing-status ${status}`}>{pronunciationStatusLabels[lang][status]}</span>
        </div>
      </div>

      <section className="detail-block">
        <strong>{t.coreDifference}</strong>
        <p>{localizedText(group.coreDifference, lang)}</p>
      </section>
      <section className="detail-block">
        <strong>{t.pronunciationMethod}</strong>
        <p>{localizedText(group.pronunciationMethod, lang)}</p>
      </section>
      <section className="detail-block warning">
        <strong>{t.commonMistake}</strong>
        <p>{localizedText(group.commonMistake, lang)}</p>
      </section>
      <section className="detail-block">
        <strong>{t.minimalPairs}</strong>
        <MinimalPairList pairs={group.minimalPairs} lang={lang} playLabel={t.play} onPlayPair={onPlayPair} />
      </section>
      <ListeningPracticePanel pairs={group.minimalPairs} lang={lang} />
      <ShadowingPracticePanel lang={lang} />
      <section className="detail-block">
        <strong>{t.practiceTasks}</strong>
        <ul className="practice-task-list">
          {group.practiceTasks.map((task) => <li key={localizedText(task, "zh")}>{localizedText(task, lang)}</li>)}
        </ul>
      </section>
      <PracticeActions lang={lang} onSetStatus={onSetStatus} />
    </aside>
  );
}
