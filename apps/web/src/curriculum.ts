import type { Competency, Subject } from "@learncoreskills/competency-model";

export const mathematicsSubject: Subject = {
  id: "mathematics",
  nameKey: "subject.mathematics.name",
};

export const mentalAdditionCompetency: Competency = {
  id: "math.addition.mental",
  nameKey: "competency.math.addition.mental.name",
  descriptionKey: "competency.math.addition.mental.description",
  subjectId: "mathematics",
  level: 1,
  tierCount: 5,
  prerequisiteIds: [],
};
