import { readFile } from "node:fs/promises";
import path from "node:path";

const researchRoot = "docs/research";
const workProgramPath = `${researchRoot}/nhm2-spherical-boson-star-v2-work-program.md`;
const checkpointName = (version) => `nhm2-p8q-local-development-v${version}.md`;

export async function resolveCurrentP8qDocumentChain(repoRoot) {
  const workProgram = await readFile(path.join(repoRoot, workProgramPath), "utf8");
  const currentSection = workProgram.match(/Current local continuation:[\s\S]{0,1600}/u)?.[0];
  const version = Number(currentSection?.match(/\]\(\.\/nhm2-p8q-local-development-v(\d+)\.md\)/u)?.[1]);
  if (!Number.isSafeInteger(version) || version < 1 || version > 32) {
    throw new Error("Active P8Q checkpoint is missing or outside the bounded desktop document chain");
  }

  const documents = [];
  for (let current = 1; current <= version; current += 1) {
    const name = checkpointName(current);
    const relative = `${researchRoot}/${name}`;
    const packet = await readFile(path.join(repoRoot, relative), "utf8");
    if (current > 1 && !packet.includes(`](./${checkpointName(current - 1)})`)) {
      throw new Error(`P8Q checkpoint ${name} does not link to its v${current - 1} predecessor`);
    }
    documents.push(relative);
  }
  return documents;
}
