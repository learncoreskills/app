/** Static copy of the adult-facing pages React renders only after boot, so crawlers see real text:
 *  the parent area and the mental math tips list. React replaces it on mount. */
import type { Language } from "@learncoreskills/preferences";

interface Section {
  h2: string;
  paragraphs: string[];
}

interface PageCopy {
  h1: string;
  intro: string;
  sections: Section[];
  links: [path: string, label: string][];
}

const PARENT: Record<Language, PageCopy> = {
  en: {
    h1: "Parent area",
    intro:
      "The parent area is where adults follow a child's practice and look after their data. It needs no account: everything it shows is read from the browser on the device you are using.",
    sections: [
      {
        h2: "Follow your child's progress",
        paragraphs: [
          "Pick the child who is learning, then open the parent area. You will find a skill map, a mathematics chart, a report with what is going well and what needs more practice, and a table of skills. A skill that has not been played yet shows as not played, never as failed.",
          "A skill shows as passed once the average of its activities reaches the pass mark. Until then it shows as not yet, which is a good way to talk about it at home too. These results come from short games, so look at them now and then rather than every day, and compare your child only with their own earlier results.",
        ],
      },
      {
        h2: "Export, import and move to another device",
        paragraphs: [
          "Progress is saved in your browser, not on our servers. Export a child's data to get a file you keep wherever you like, then import it on another tablet or computer to carry on where you stopped. If a profile with the same name already exists, the site asks whether to add a new one, replace it or cancel.",
          "You can also keep an encrypted backup in your own GitHub account. It is optional, it is encrypted in your browser with a passphrase only you know, and nothing is sent unless you press the button.",
        ],
      },
      {
        h2: "You stay in control",
        paragraphs: [
          "You can delete a child's profile and results at any time; the site asks for confirmation because this cannot be undone. Clearing your browser data removes them too, so export first if you want to keep them.",
          "Optional practice notes, which help improve the activities, are off until a parent turns them on, and turning them off deletes them. Children's activity screens never show advertising.",
        ],
      },
    ],
    links: [
      ["/en/docs/reading-progress", "Reading your child's progress"],
      ["/en/docs/saving-and-moving-progress", "Saving and moving progress"],
      ["/en/docs/encrypted-backup", "Encrypted backup"],
      ["/en/privacy", "Privacy"],
    ],
  },
  fr: {
    h1: "Espace parent",
    intro:
      "L'espace parent permet aux adultes de suivre les exercices d'un enfant et de veiller sur ses données. Aucun compte n'est nécessaire : tout ce qu'il affiche provient du navigateur de l'appareil que vous utilisez.",
    sections: [
      {
        h2: "Suivre les progrès de votre enfant",
        paragraphs: [
          "Choisissez l'enfant qui apprend, puis ouvrez l'espace parent. Vous y trouverez une carte des compétences, un graphique de mathématiques, un rapport sur ce qui va bien et ce qui reste à pratiquer, ainsi qu'un tableau des compétences. Une compétence qui n'a pas encore été essayée apparaît comme non jouée, jamais comme échouée.",
          "Une compétence est réussie lorsque la moyenne de ses activités atteint le seuil de réussite. Jusque-là, elle n'est pas encore acquise, une bonne façon d'en parler aussi à la maison. Ces résultats viennent de jeux courts : consultez-les de temps en temps plutôt que chaque jour, et comparez votre enfant seulement avec ses propres résultats passés.",
        ],
      },
      {
        h2: "Exporter, importer et changer d'appareil",
        paragraphs: [
          "Les progrès sont enregistrés dans votre navigateur, pas sur nos serveurs. Exportez les données d'un enfant pour obtenir un fichier que vous gardez où vous voulez, puis importez-le sur une autre tablette ou un autre ordinateur pour reprendre au même point. Si un profil du même nom existe déjà, le site vous demande s'il faut en ajouter un nouveau, le remplacer ou annuler.",
          "Vous pouvez aussi conserver une sauvegarde chiffrée dans votre propre compte GitHub. Elle est facultative, elle est chiffrée dans votre navigateur avec une phrase secrète que vous seul connaissez, et rien n'est envoyé tant que vous n'appuyez pas sur le bouton.",
        ],
      },
      {
        h2: "Vous gardez le contrôle",
        paragraphs: [
          "Vous pouvez supprimer le profil et les résultats d'un enfant à tout moment ; le site demande une confirmation, car cette action est irréversible. Effacer les données du navigateur les supprime aussi : exportez d'abord si vous souhaitez les garder.",
          "Les notes d'exercice facultatives, qui aident à améliorer les activités, restent désactivées tant qu'un parent ne les active pas, et les désactiver les efface. Les écrans d'activités des enfants n'affichent jamais de publicité.",
        ],
      },
    ],
    links: [
      ["/fr/docs/reading-progress", "Comprendre les progrès de votre enfant"],
      ["/fr/docs/saving-and-moving-progress", "Enregistrer et déplacer les progrès"],
      ["/fr/docs/encrypted-backup", "Sauvegarde chiffrée"],
      ["/fr/privacy", "Confidentialité"],
    ],
  },
};

export const MATH_TIPS_PATH = "/mathematics/math-tips";

export const MATH_TIPS_META: Record<Language, { title: string; description: string }> = {
  en: {
    title: "Mental math tips — learnCoreSkills",
    description: "Learn a mental math trick, try it, then race the clock. Short lessons with printable worksheets.",
  },
  fr: {
    title: "Astuces de calcul mental — learnCoreSkills",
    description: "Apprends une astuce de calcul mental, essaie-la, puis défie le chronomètre. Leçons courtes et fiches à imprimer.",
  },
};

const MATH_TIPS: Record<Language, PageCopy> = {
  en: {
    h1: "Mental math tips",
    intro: "Learn a trick, try it, then race the clock. Score 80 % or more in Speed to open the next lesson.",
    sections: [],
    links: [
      ["/en/docs/printable-mental-maths", "Printable mental math sheets"],
      ["/en/mathematics", "Mathematics"],
    ],
  },
  fr: {
    h1: "Astuces de calcul mental",
    intro: "Apprends une astuce, essaie-la, puis défie le chronomètre. Obtiens 80 % ou plus en Vitesse pour ouvrir la leçon suivante.",
    sections: [],
    links: [
      ["/fr/docs/printable-mental-maths", "Fiches de calcul mental à imprimer"],
      ["/fr/mathematics", "Mathématiques"],
    ],
  },
};

/** Copy is fixed text written here (no user input), so it needs no escaping. */
function render({ h1, intro, sections, links }: PageCopy): string {
  const body = sections
    .map(({ h2, paragraphs }) => `<h2>${h2}</h2>${paragraphs.map((p) => `<p>${p}</p>`).join("")}`)
    .join("");
  const list = links.map(([path, label]) => `<li><a href="${path}">${label}</a></li>`).join("");
  return `<main><article><h1>${h1}</h1><p>${intro}</p>${body}<ul>${list}</ul></article></main>`;
}

export const parentBodyHtml = (lang: Language): string => render(PARENT[lang]);
export const mathTipsBodyHtml = (lang: Language): string => render(MATH_TIPS[lang]);
