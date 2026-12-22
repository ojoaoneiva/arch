/** The open project as the interface sees it: created on start, saved through the platform. */
import type { PlatformServices, ProjectView } from "@grafita/core";
import { useCallback, useEffect, useState } from "react";

export interface OpenProjectState {
  readonly project: ProjectView | undefined;
  readonly title: string;
  readonly save: () => void;
}

export const useProject = (platform: PlatformServices, untitledName: string): OpenProjectState => {
  const [project, setProject] = useState<ProjectView | undefined>();

  useEffect(() => {
    void platform.project.create(untitledName).then((created) => {
      if (created.ok) setProject(created.value);
    });
  }, [platform, untitledName]);

  const save = useCallback(() => {
    if (project === undefined) return;
    void platform.project.save(project.snapshot).then((saved) => {
      if (saved.ok) setProject(saved.value);
    });
  }, [platform, project]);

  return { project, title: project?.title ?? project?.snapshot.project.name ?? "", save };
};
