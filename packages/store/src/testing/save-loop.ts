// Child process for the crash test: saves forever until killed. Never imported by the app.
import { join } from "node:path";
import { createProject } from "../project-store.ts";
import { sampleModel } from "./fixtures.ts";

const [dir, file] = process.argv.slice(2);
if (dir === undefined || file === undefined) process.exit(2);
const project = createProject(join(dir, "work"), sampleModel(3000, "loop"));
if (!project.ok) process.exit(3);
process.stdout.write("ready\n");
for (let i = 0; ; i += 1) {
  project.value.write(sampleModel(3000, `loop-${String(i)}`));
  project.value.save(file);
}
