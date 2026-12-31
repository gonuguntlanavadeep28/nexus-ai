"use client";
import * as React from "react";
import { useParams } from "next/navigation";
import { ExperienceForm } from "@/components/phase08/community";
import { api } from "@/components/phase08/shared";
import type { ExperienceRow } from "@/lib/phase08/types";
export default function EditExperiencePage() {
  const { id } = useParams<{ id: string }>();
  const [exp, setExp] = React.useState<ExperienceRow | null>(null);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    api(`/api/v1/community/experiences/${id}`)
      .then((d) => setExp({ ...d.experience,
        questions: d.questions.length ? d.questions : d.experience.questions }))
      .catch((e) => setError(e.message));
  }, [id]);
  return (<div className="mx-auto max-w-3xl">
    <h1 className="text-4xl font-semibold tracking-tight text-ink">Edit experience</h1>
    <div className="mt-8">{error ? <p className="text-danger">{error}</p>
      : exp ? <ExperienceForm initial={exp} id={id} /> : <p className="text-grey">Loading…</p>}</div>
  </div>);
}
