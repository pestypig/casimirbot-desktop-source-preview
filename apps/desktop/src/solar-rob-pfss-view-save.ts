import { open } from "node:fs/promises";
import path from "node:path";
import { verifySolarRobPfssViewRecipe } from "../../../shared/solar-rob-pfss-view-recipe";
import { robPfssImageProjectionSchema } from "../../../shared/solar-rob-pfss-image-projection";
import type { SolarObservationSaveResult } from "../../../shared/solar-observation-save";

const MAX_RECIPE_BYTES = 4_000_000;

type Dependencies = {
  authorize: () => Promise<void>;
  selectDestination: () => Promise<string | null>;
};

function createVerifiedSolarJsonSaver(dependencies: Dependencies, kind: string,
  verify: (input: unknown) => Promise<unknown> | unknown) {
  let busy = false;
  return async (input: unknown): Promise<SolarObservationSaveResult> => {
    if (busy) return { status: "failed", reason: `Another ${kind} save is pending` };
    busy = true;
    try {
      await dependencies.authorize();
      if (typeof input !== "string" || Buffer.byteLength(input, "utf8") > MAX_RECIPE_BYTES)
        return { status: "failed", reason: `Expected ${kind} JSON within the 4 MB limit` };
      const checked = await verify(JSON.parse(input));
      const text = JSON.stringify(checked, null, 2);
      const destination = await dependencies.selectDestination();
      if (destination === null) return { status: "cancelled" };
      await dependencies.authorize();
      if (!path.isAbsolute(destination) || path.extname(destination).toLowerCase() !== ".json" ||
          (process.platform === "win32" && (destination.slice(2).includes(":") ||
            /^(?:\\\\[?.]\\)/.test(destination))))
        return { status: "failed", reason: "Select a new .json file" };
      const handle = await open(destination, "wx", 0o600);
      try {
        await handle.writeFile(text, "utf8");
        await handle.sync();
      } finally {
        await handle.close();
      }
      return { status: "saved", fileName: path.basename(destination), bytes: Buffer.byteLength(text, "utf8") };
    } catch (error) {
      return { status: "failed", reason: (error as NodeJS.ErrnoException)?.code === "EEXIST"
        ? "File already exists; choose a new name (existing files are never overwritten)"
        : `${kind} save failed validation, authorization or file writing` };
    } finally {
      busy = false;
    }
  };
}

/** Save only a content-addressed ROB view recipe to a new owner-selected JSON file. */
export function createSolarRobPfssViewSaver(dependencies: Dependencies) {
  return createVerifiedSolarJsonSaver(dependencies, "ROB view", verifySolarRobPfssViewRecipe);
}

/** Preserve the UI projection as labeled model display coordinates, not verified footpoints. */
export function createSolarRobImageEndpointSaver(dependencies: Dependencies) {
  return createVerifiedSolarJsonSaver(dependencies, "ROB image endpoint", input => {
    const checked = robPfssImageProjectionSchema.parse(input);
    if (checked.sourceFitsBytesRehashed || checked.displayBytesRehashed)
      throw new Error("Renderer endpoint export cannot claim source byte readback");
    return checked;
  });
}
