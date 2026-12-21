import "server-only";
import { listContent } from "@/lib/public-api";
import { shortNameOf } from "./view";

/** Programme choices for the public forms, from the live programme list. */

function label(p: { data: { shortName: string; title: string } }) {
  const short = shortNameOf(p.data as never);
  return p.data.shortName && p.data.shortName !== p.data.title ? `${short}: ${p.data.title}` : short;
}

/** Programmes whose student application form is switched on. */
export async function applyingProgrammes() {
  const { items } = await listContent("programme");
  return items
    .filter((p) => p.data.applicationForm.enabled && p.data.applicationForm.formType === "student_application")
    .map((p) => ({ id: p.id, label: label(p) }));
}

/** Running programmes a school could ask for. */
export async function schoolProgrammes() {
  const { items } = await listContent("programme");
  return items
    .filter((p) => p.data.programmeStatus === "active" && p.data.audiences.includes("schools"))
    .map((p) => ({ id: p.id, label: label(p) }));
}
