import { Link } from "react-router-dom";

import { allSubjects, subjectLabels } from "../curriculum.js";

/** 022-home-subjects-navigation: home page's subject picker — data-driven so a future subject needs no structural change here, only a new curriculum.ts entry. */
export function SubjectsList() {
  return (
    <div className="card">
      <h2 className="card-title">
        <span aria-hidden="true">📚</span>Subjects
      </h2>
      <ul className="subject-list">
        {allSubjects.map((subject) => (
          <li key={subject.id}>
            <Link to={`/subjects/${subject.id}`} className="btn subject-link">
              {subjectLabels[subject.id] ?? subject.id}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
