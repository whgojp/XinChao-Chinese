import { CheckCircle2, Mic, RotateCcw, Volume2 } from "lucide-react";
import { useState } from "react";
import { pronunciationMessages } from "../../i18n/pronunciation";
import { PronunciationLang } from "../../types/pronunciation";

type ShadowingStep = "listen" | "speak" | "review" | "done";

export function ShadowingPracticePanel({ lang }: { lang: PronunciationLang }) {
  const [step, setStep] = useState<ShadowingStep>("listen");
  const steps: ShadowingStep[] = ["listen", "speak", "review", "done"];
  const t = pronunciationMessages[lang];
  const stepLabels: Record<ShadowingStep, string> = {
    listen: t.listenStep,
    speak: t.speakStep,
    review: t.reviewStep,
    done: t.doneStep,
  };

  return (
    <section className="training-panel">
      <div className="training-panel-head">
        <strong>{t.shadowingPractice}</strong>
        <span>{stepLabels[step]}</span>
      </div>
      <div className="shadowing-steps">
        {steps.map((item, index) => (
          <button key={item} className={step === item ? "active" : ""} type="button" onClick={() => setStep(item)}>
            {index + 1}. {stepLabels[item]}
          </button>
        ))}
      </div>
      <div className="shadowing-actions">
        <button type="button" onClick={() => setStep("listen")}><Volume2 size={15} />{t.listenStep}</button>
        <button type="button" onClick={() => setStep("speak")}><Mic size={15} />{t.startPractice}</button>
        <button type="button" onClick={() => setStep("done")}><CheckCircle2 size={15} />{t.doneStep}</button>
        <button type="button" onClick={() => setStep("listen")}><RotateCcw size={15} />{t.restart}</button>
      </div>
      <p>{t.shadowingReserved}</p>
    </section>
  );
}
