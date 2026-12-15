import { TECHNIQUE_TEXTS_EN, TECHNIQUE_TEXTS_FR } from "./mathTipsTechniques.js";

/** UI + technique strings of the mental-math trainer (spec 089), spread into `strings.ts`. */
const uiEn = {
  "mathTips.navLabel": "Math tips",
  "mathTips.title": "Mental math tips",
  "mathTips.intro": "Learn a trick, try it, then race the clock. Score 80 % or more in Speed to open the next lesson.",
  "mathTips.sheetLink": "Print a mental-math sheet",
  "mathTips.tipsLink": "Learn the tricks to go faster",
  "mathTips.stage.1": "Within 20",
  "mathTips.stage.2": "Within 100",
  "mathTips.stage.3": "Multiplying",
  "mathTips.stage.4": "Dividing",
  "mathTips.stage.5": "Signs, percent and decimals",
  "mathTips.lesson": "Lesson",
  "mathTips.review": "Review",
  "mathTips.locked": "Locked",
  "mathTips.done": "Done",
  "mathTips.open": "Open",
  "mathTips.bestTime": "Best time",
  "mathTips.starsLabel": "stars",
  "mathTips.secondsUnit": "s per question",
  "mathTips.backToList": "Back to all lessons",
  "mathTips.stepLearn": "Learn",
  "mathTips.stepTry": "Try",
  "mathTips.stepSpeed": "Speed",
  "mathTips.tipLabel": "Tip",
  "mathTips.exampleLabel": "Example",
  "mathTips.startTry": "Let me try",
  "mathTips.startSpeed": "Start Speed",
  "mathTips.reviewIntro": "A mix of the tricks you have learned so far. Answer as fast as you can.",
  "mathTips.speedIntro": "10 questions against the clock, no tip. Go!",
  "mathTips.answerLabel": "Your answer",
  "mathTips.check": "Check",
  "mathTips.next": "Next",
  "mathTips.finish": "See my result",
  "mathTips.correct": "Correct!",
  "mathTips.wrong": "Not quite. Here are the steps:",
  "mathTips.resultTitle": "Your result",
  "mathTips.accuracy": "Correct answers",
  "mathTips.avgTime": "Average time",
  "mathTips.unlocked": "Well done! The next lesson is open.",
  "mathTips.passed": "Well done! You passed this lesson.",
  "mathTips.notPassed": "Score 80 % or more to pass. Read the tip again and try once more.",
  "mathTips.tryAgain": "Try again",
  "mathTips.nextLesson": "Next lesson",
  "mathTips.practiceSheet": "Practise on a sheet",
} as const;

const uiFr: Record<keyof typeof uiEn, string> = {
  "mathTips.navLabel": "Astuces de calcul",
  "mathTips.title": "Astuces de calcul mental",
  "mathTips.intro": "Apprends une astuce, essaie-la, puis défie le chronomètre. Obtiens 80 % ou plus en Vitesse pour ouvrir la leçon suivante.",
  "mathTips.sheetLink": "Imprimer une feuille de calcul mental",
  "mathTips.tipsLink": "Apprendre les astuces pour aller plus vite",
  "mathTips.stage.1": "Jusqu'à 20",
  "mathTips.stage.2": "Jusqu'à 100",
  "mathTips.stage.3": "Multiplication",
  "mathTips.stage.4": "Division",
  "mathTips.stage.5": "Signes, pourcentages et décimaux",
  "mathTips.lesson": "Leçon",
  "mathTips.review": "Révision",
  "mathTips.locked": "Verrouillée",
  "mathTips.done": "Réussie",
  "mathTips.open": "Ouverte",
  "mathTips.bestTime": "Meilleur temps",
  "mathTips.starsLabel": "étoiles",
  "mathTips.secondsUnit": "s par question",
  "mathTips.backToList": "Retour à toutes les leçons",
  "mathTips.stepLearn": "Apprendre",
  "mathTips.stepTry": "Essayer",
  "mathTips.stepSpeed": "Vitesse",
  "mathTips.tipLabel": "Astuce",
  "mathTips.exampleLabel": "Exemple",
  "mathTips.startTry": "Je veux essayer",
  "mathTips.startSpeed": "Commencer la Vitesse",
  "mathTips.reviewIntro": "Un mélange des astuces apprises jusqu'ici. Réponds le plus vite possible.",
  "mathTips.speedIntro": "10 questions contre la montre, sans astuce. C'est parti !",
  "mathTips.answerLabel": "Ta réponse",
  "mathTips.check": "Vérifier",
  "mathTips.next": "Suivante",
  "mathTips.finish": "Voir mon résultat",
  "mathTips.correct": "Bravo !",
  "mathTips.wrong": "Pas tout à fait. Voici les étapes :",
  "mathTips.resultTitle": "Ton résultat",
  "mathTips.accuracy": "Bonnes réponses",
  "mathTips.avgTime": "Temps moyen",
  "mathTips.unlocked": "Bravo ! La leçon suivante est ouverte.",
  "mathTips.passed": "Bravo ! Tu as réussi cette leçon.",
  "mathTips.notPassed": "Obtiens 80 % ou plus pour réussir. Relis l'astuce et essaie encore.",
  "mathTips.tryAgain": "Réessayer",
  "mathTips.nextLesson": "Leçon suivante",
  "mathTips.practiceSheet": "S'entraîner sur une feuille",
};

type TechniqueId = keyof typeof TECHNIQUE_TEXTS_EN;
type TechniqueKey = `mathTips.technique.${TechniqueId}.${"name" | "tip" | "example"}`;

function techniqueStrings(texts: Record<string, readonly [string, string, string]>): Record<TechniqueKey, string> {
  const out: Record<string, string> = {};
  for (const [id, [name, tip, example]] of Object.entries(texts)) {
    out[`mathTips.technique.${id}.name`] = name;
    out[`mathTips.technique.${id}.tip`] = tip;
    out[`mathTips.technique.${id}.example`] = example;
  }
  return out as Record<TechniqueKey, string>;
}

export type MathTipsKey = keyof typeof uiEn | TechniqueKey;

export const mathTipsEn: Record<MathTipsKey, string> = { ...uiEn, ...techniqueStrings(TECHNIQUE_TEXTS_EN) };
export const mathTipsFr: Record<MathTipsKey, string> = { ...uiFr, ...techniqueStrings(TECHNIQUE_TEXTS_FR) };
