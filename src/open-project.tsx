import { Action, ActionPanel, Icon, List, closeMainWindow, open, showToast, Toast } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { promisify } from "node:util";

// The project logic lives in the Rex config (~/.config/rex/init.lua on each machine): project_list and
// project_open. Projects come from this Mac and from every reachable host in `rex hosts`.
const REX = `${homedir()}/Library/Application Support/com.superlogical.rex/RexServer/Versions/Current/Rex Server.app/Contents/MacOS/rex`;

type Project = { path: string; name: string; title: string; open: boolean; host?: string };
type Run = "claude" | "cursor" | "shell" | "session";
type Client = { client_id: string; info?: { kind?: string; label?: string }; principal?: { transport?: string } };

async function rex(host: string | undefined, ...args: string[]) {
  const { stdout } = await promisify(execFile)(REX, [...(host ? ["-S", host] : []), ...args], { timeout: 15000 });
  return stdout;
}

async function clients(host?: string) {
  return (JSON.parse(await rex(host, "client", "ls", "--json")) as { clients: Client[] }).clients;
}

// The Rex app on this Mac, as the host knows it: it goes by the same label everywhere
async function thisMacsApp(host?: string) {
  const local = (await clients()).find((c) => c.info?.kind === "app" && c.principal?.transport === "unix");
  if (!host) return local?.client_id;
  const label = local?.info?.label;
  return (await clients(host)).find((c) => c.info?.kind === "app" && label && c.info?.label === label)?.client_id;
}

async function hosts() {
  const { hosts } = JSON.parse(await rex(undefined, "hosts", "check", "--json")) as {
    hosts: { label: string; status: string }[];
  };
  return hosts.filter((h) => h.status === "reachable").map((h) => h.label);
}

async function listProjects(host?: string) {
  const list = JSON.parse(await rex(host, "do", "project_list", "--json")) as Project[];
  return list.map((p) => ({ ...p, host }));
}

async function allProjects() {
  // A host that is down, or whose config lacks project_list, just adds nothing
  const remote = await hosts().catch(() => [] as string[]);
  const lists = await Promise.allSettled([listProjects(), ...remote.map((h) => listProjects(h))]);
  if (lists[0].status === "rejected") throw lists[0].reason;
  return lists.flatMap((l) => (l.status === "fulfilled" ? l.value : []));
}

async function openProject(project: Project, run: Run) {
  const where = project.host ? ` on ${project.host}` : "";
  const toast = await showToast({ style: Toast.Style.Animated, title: `Opening ${project.name}${where}` });
  try {
    const client = await thisMacsApp(project.host);
    await rex(
      project.host,
      ...(client ? ["-C", client] : []),
      "do",
      "project_open",
      `project=${project.path}`,
      `run=${run}`,
    );
    await open("/Applications/Rex.app");
    await toast.hide();
    await closeMainWindow({ clearRootSearch: true });
  } catch (error) {
    toast.style = Toast.Style.Failure;
    toast.title = `Couldn't open ${project.name}${where}`;
    toast.message = error instanceof Error ? error.message : String(error);
  }
}

export default function Command() {
  const { data, isLoading } = useCachedPromise(allProjects, [], {
    failureToastOptions: { title: "Couldn't list projects", message: "Is Rex running?" },
  });

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter projects">
      {data?.map((project) => (
        <List.Item
          key={`${project.host ?? ""}:${project.path}`}
          title={project.title}
          subtitle={project.path.replace(homedir(), "~")}
          icon={project.host ? Icon.Network : Icon.Folder}
          keywords={[project.name, project.path.split("/").pop() ?? "", ...(project.host ? [project.host] : [])]}
          accessories={[
            ...(project.open ? [{ tag: "open" }] : []),
            ...(project.host ? [{ text: project.host, icon: Icon.Network }] : []),
          ]}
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
              {!project.host && <Action.ShowInFinder path={project.path} />}
              <Action.CopyToClipboard title="Copy Path" content={project.path} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
