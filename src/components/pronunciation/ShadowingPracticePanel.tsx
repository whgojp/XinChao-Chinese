import { CheckCircle2, Mic, RotateCcw, Volume2 } from "lucide-react";
import { useState } from "react";

type ShadowingStep = "listen" | "speak" | "review" | "done";

const stepLabels: Record<ShadowingStep, string> = {
  listen: "听标准音",
  speak: "跟读",
  review: "再听一次",
  done: "完成跟读",
};

export function ShadowingPracticePanel() {
  const [step, setStep] = useState<ShadowingStep>("listen");
  const steps: ShadowingStep[] = ["listen", "speak", "review", "done"];

  return (
    <section className="training-panel">
      <div className="training-panel-head">
        <strong>跟读练习</strong>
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
        <button type="button" onClick={() => setStep("listen")}><Volume2 size={15} />听标准音</button>
        <button type="button" onClick={() => setStep("speak")}><Mic size={15} />开始跟读</button>
        <button type="button" onClick={() => setStep("done")}><CheckCircle2 size={15} />完成跟读</button>
        <button type="button" onClick={() => setStep("listen")}><RotateCcw size={15} />重来</button>
      </div>
      <p>当前版本保留跟读流程，不进行录音评分。</p>
    </section>
  );
}
