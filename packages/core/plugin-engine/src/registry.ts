import type { Competency } from "@learncoreskills/competency-model";

import type { Plugin } from "./types.js";

export interface ValidationResult {
  valid: boolean;
  errors: PluginRegistryError[];
}

export type PluginRegistryError =
  | { kind: "duplicate-plugin-id"; id: string }
  | { kind: "unknown-competency-reference"; pluginId: string; competencyId: string };

export interface PluginRegistry {
  getPlugin(id: string): Plugin | undefined;
  getPluginsForCompetency(competencyId: string): Plugin[];
  all(): Plugin[];
}

/**
 * Validates a set of plugins against a set of competencies: unique plugin ids, and every
 * competencyId a plugin declares must exist in `competencies`. Pure function: same input always
 * yields the same result.
 */
export function validatePluginRegistry(
  plugins: Plugin[],
  competencies: Competency[],
): ValidationResult {
  const errors: PluginRegistryError[] = [];
  const knownCompetencyIds = new Set(competencies.map((c) => c.id));

  const seenPluginIds = new Set<string>();
  for (const plugin of plugins) {
    if (seenPluginIds.has(plugin.id)) {
      errors.push({ kind: "duplicate-plugin-id", id: plugin.id });
    }
    seenPluginIds.add(plugin.id);
  }

  for (const plugin of plugins) {
    for (const competencyId of plugin.competencyIds) {
      if (!knownCompetencyIds.has(competencyId)) {
        errors.push({
          kind: "unknown-competency-reference",
          pluginId: plugin.id,
          competencyId,
        });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function describeError(error: PluginRegistryError): string {
  switch (error.kind) {
    case "duplicate-plugin-id":
      return `duplicate plugin id: "${error.id}"`;
    case "unknown-competency-reference":
      return `plugin "${error.pluginId}" references unknown competency id: "${error.competencyId}"`;
  }
}

/**
 * Validates via validatePluginRegistry and throws a single Error (message lists every problem
 * found) if invalid, otherwise returns a ready-to-use PluginRegistry.
 */
export function createRegistry(plugins: Plugin[], competencies: Competency[]): PluginRegistry {
  const result = validatePluginRegistry(plugins, competencies);
  if (!result.valid) {
    const messages = result.errors.map(describeError).join("; ");
    throw new Error(`Invalid plugin registry: ${messages}`);
  }

  const byId = new Map(plugins.map((p) => [p.id, p]));

  return {
    getPlugin(id: string): Plugin | undefined {
      return byId.get(id);
    },
    getPluginsForCompetency(competencyId: string): Plugin[] {
      return plugins.filter((p) => p.competencyIds.includes(competencyId));
    },
    all(): Plugin[] {
      return [...plugins];
    },
  };
}
