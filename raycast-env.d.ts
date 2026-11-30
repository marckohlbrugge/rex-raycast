/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Command - Typed into each new tab, such as claude or nvim. Leave empty for a plain shell. */
  "command"?: string,
  /** Projects Folders - Comma-separated folders whose git repos are your projects. Leave empty to use whichever of ~/Code, ~/Projects, ~/Developer, ~/dev, ~/src, ~/repos, ~/git, ~/GitHub, ~/Documents/GitHub and ~/workspace exist. */
  "projectFolders"?: string,
  /** Other Hosts - Also list projects on the hosts in `rex hosts`, using the same folders there. */
  "otherHosts": boolean
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `open-project` command */
  export type OpenProject = ExtensionPreferences & {}
  /** Preferences accessible in the `search-sessions` command */
  export type SearchSessions = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `open-project` command */
  export type OpenProject = {}
  /** Arguments passed to the `search-sessions` command */
  export type SearchSessions = {}
}

