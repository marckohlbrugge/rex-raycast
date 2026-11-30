import { Action, ActionPanel, Icon, List, closeMainWindow, open, showToast, Toast } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { promisify } from "node:util";

// The project logic lives in the Rex config (~/.config/rex/init.lua): project_list and project_open
const REX = `${homedir()}/Library/Application Support/com.superlogical.rex/RexServer/Versions/Current/Rex Server.app/Contents/MacOS/rex`;

type Project = { path: string; name: string; title: string; open: boolean };
type Run = "claude" | "cursor" | "shell" | "session";

async function rex(...args: string[]) {
  const { stdout } = await promisify(execFile)(REX, args, { timeout: 15000 });
  return stdout;
}

// The Rex app on this Mac, so the switch happens here and not on another machine's app
async function localClient() {
  const { clients } = JSON.parse(await rex("client", "ls", "--json")) as {
    clients: { client_id: string; info?: { kind?: string }; principal?: { transport?: string } }[];
  };
  return clients.find((c) => c.info?.kind === "app" && c.principal?.transport === "unix")?.client_id;
}

async function openProject(project: Project, run: Run) {
  const toast = await showToast({ style: Toast.Style.Animated, title: `Opening ${project.name}` });
  try {
    const client = await localClient();
    await rex(...(client ? ["-C", client] : []), "do", "project_open", `project=${project.path}`, `run=${run}`);
    await open("/Applications/Rex.app");
    await toast.hide();
    await closeMainWindow({ clearRootSearch: true });
  } catch (error) {
    toast.style = Toast.Style.Failure;
    toast.title = `Couldn't open ${project.name}`;
    toast.message = error instanceof Error ? error.message : String(error);
  }
}

export default function Command() {
  const { data, isLoading } = useCachedPromise(
    async () => JSON.parse(await rex("do", "project_list", "--json")) as Project[],
    [],
    {
      failureToastOptions: { title: "Couldn't list projects", message: "Is Rex running?" },
    },
  );

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter projects">
      {data?.map((project) => (
        <List.Item
          key={project.path}
          title={project.title}
          subtitle={project.path.replace(homedir(), "~")}
          icon={Icon.Folder}
          keywords={[project.name, project.path.split("/").pop() ?? ""]}
          accessories={project.open ? [{ tag: "open" }] : []}
          actions={
            <ActionPanel>
              <Action title="New Claude Tab" icon={Icon.SpeechBubble} onAction={() => openProject(project, "claude")} />
              <Action
                title="Go to Session"
                icon={Icon.AppWindow}
                shortcut={{ modifiers: ["cmd"], key: "return" }}
                onAction={() => openProject(project, "session")}
              />
              <Action
                title="New Cursor Agent Tab"
                icon={Icon.Code}
                shortcut={{ modifiers: ["cmd"], key: "u" }}
                onAction={() => openProject(project, "cursor")}
              />
              <Action
                title="New Shell Tab"
                icon={Icon.Terminal}
                shortcut={{ modifiers: ["cmd"], key: "t" }}
                onAction={() => openProject(project, "shell")}
              />
              <Action.ShowInFinder path={project.path} />
              <Action.CopyToClipboard title="Copy Path" content={project.path} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
