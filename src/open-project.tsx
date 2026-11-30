import {
  Action,
  ActionPanel,
  Icon,
  List,
  Toast,
  closeMainWindow,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
} from "@raycast/api";
import { useCachedPromise, useFrecencySorting } from "@raycast/utils";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { allProjects, openProject, Project } from "./rex";

const key = (p: Project) => `${p.host ?? ""}:${p.path}`;

async function open_(project: Project, options: { command?: string; tab: boolean }, done: () => void) {
  const where = project.host ? ` on ${project.host}` : "";
  const toast = await showToast({ style: Toast.Style.Animated, title: `Opening ${project.name}${where}` });
  try {
    const result = await openProject(project, options);
    done();
    execFile("/usr/bin/open", ["-b", "com.superlogical.rex"]);
    if (result.switched) {
      await toast.hide();
      await closeMainWindow({ clearRootSearch: true });
    } else {
      toast.style = Toast.Style.Success;
      toast.title = `Opened ${project.name}${where}`;
      toast.message = "Turn on Remote Control in Rex's settings to switch to it automatically.";
    }
  } catch (error) {
    toast.style = Toast.Style.Failure;
    toast.title = `Couldn't open ${project.name}${where}`;
    toast.message = error instanceof Error ? error.message : String(error);
  }
}

export default function Command() {
  const { command } = getPreferenceValues<Preferences>();
  const { data, isLoading, revalidate } = useCachedPromise(allProjects, [], {
    failureToastOptions: { title: "Couldn't list projects" },
  });
  const { data: sorted, visitItem } = useFrecencySorting(data, { key });
  const run = command?.trim() || undefined;

  const item = (project: Project) => {
    const done = () => {
      visitItem(project);
      revalidate();
    };
    const newTab = (
      <Action
        title={run ? `New Tab with ${run}` : "New Tab"}
        icon={Icon.Plus}
        onAction={() => open_(project, { command: run, tab: true }, done)}
      />
    );
    const goTo = (
      <Action
        title="Go to Session"
        icon={Icon.AppWindow}
        shortcut={{ modifiers: ["cmd"], key: "return" }}
        onAction={() => open_(project, { tab: false }, done)}
      />
    );
    return (
      <List.Item
        key={key(project)}
        title={project.name}
        subtitle={project.host ? project.path : project.path.replace(homedir(), "~")}
        icon={Icon.Folder}
        keywords={project.host ? [project.host] : []}
        accessories={[
          ...(project.session ? [{ tag: project.session.label, tooltip: "Rex session" }] : []),
          ...(project.host ? [{ text: project.host, icon: Icon.Network, tooltip: "Rex host" }] : []),
        ]}
        actions={
          <ActionPanel>
            {newTab}
            {goTo}
            {run && (
              <Action
                title="New Shell Tab"
                icon={Icon.Terminal}
                shortcut={{ modifiers: ["cmd"], key: "t" }}
                onAction={() => open_(project, { tab: true }, done)}
              />
            )}
            {!project.host && <Action.ShowInFinder path={project.path} />}
            <Action.CopyToClipboard title="Copy Path" content={project.path} />
            <Action
              title="Configure Extension"
              icon={Icon.Gear}
              shortcut={{ modifiers: ["cmd", "shift"], key: "," }}
              onAction={openExtensionPreferences}
            />
          </ActionPanel>
        }
      />
    );
  };

  const withSession = sorted.filter((p) => p.session);
  const rest = sorted.filter((p) => !p.session);

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search projects">
      <List.EmptyView
        title="No projects found"
        description="Projects are the git repos in your projects folders. Set them in the extension's preferences."
        actions={
          <ActionPanel>
            <Action title="Configure Extension" icon={Icon.Gear} onAction={openExtensionPreferences} />
          </ActionPanel>
        }
      />
      <List.Section title="Open in Rex">{withSession.map(item)}</List.Section>
      <List.Section title="Projects">{rest.map(item)}</List.Section>
    </List>
  );
}
