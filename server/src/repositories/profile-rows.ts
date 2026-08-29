import type { Education, Experience, SourceKind } from "@/types/user";

export interface ExperienceRow {
  id: string;
  organisation: string;
  title: string;
  location: string | null;
  started_on: string | null;
  ended_on: string | null;
  is_current: number;
  summary: string | null;
  source: string;
}

export interface EducationRow {
  id: string;
  institution: string;
  qualification: string | null;
  field_of_study: string | null;
  started_on: string | null;
  ended_on: string | null;
  source: string;
}

export function toExperience(row: ExperienceRow): Experience {
  return {
    id: row.id,
    organisation: row.organisation,
    title: row.title,
    location: row.location,
    startedOn: row.started_on,
    endedOn: row.ended_on,
    isCurrent: row.is_current === 1,
    summary: row.summary,
    source: row.source as SourceKind,
  };
}

export function toEducation(row: EducationRow): Education {
  return {
    id: row.id,
    institution: row.institution,
    qualification: row.qualification,
    fieldOfStudy: row.field_of_study,
    startedOn: row.started_on,
    endedOn: row.ended_on,
    source: row.source as SourceKind,
  };
}
