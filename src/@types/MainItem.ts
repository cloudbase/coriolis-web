/*
Copyright (C) 2017  Cloudbase Solutions SRL
This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.
This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.
You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

import type { Execution } from "./Execution";
import type { Instance, InstanceScript, UserScriptPhase } from "./Instance";
import type {
  MappingAdditionalProviderProperties,
  NetworkMap,
} from "./Network";
import type { StorageMap } from "./Endpoint";
import { Task } from "./Task";

export type MainItemInfo = {
  export_info: {
    devices: {
      nics: {
        network_name: string;
      }[];
    };
  };
};

export type UpdateData = {
  destination: any;
  source: any;
  deploy: any;
  network: NetworkMap[];
  storage: StorageMap[];
  uploadedScripts: InstanceScript[];
  removedScripts: InstanceScript[];
};
type NetworkMapSecurityGroups = {
  id: string;
  security_groups?: string[];
  additional_provider_properties?: MappingAdditionalProviderProperties;
};
// NOTE: `network_map` values may also be objects of this form, which carry
// provider-specific properties (e.g. `nic_model`) for the mapping.
export type NetworkMapDestination = {
  destination: string;
  additional_provider_properties?: MappingAdditionalProviderProperties;
};
export const isNetworkMapSecurityGroups = (
  n: any,
): n is NetworkMapSecurityGroups =>
  typeof n === "object" && n != null && Boolean(n.security_groups);
export type TransferNetworkMap = {
  [sourceNetwork: string]:
    | string
    | NetworkMapSecurityGroups
    | NetworkMapDestination;
};
export const isNetworkMapSourceDest = (n: any): n is TransferNetworkMap =>
  typeof n === "object" && n != null;
export type StorageMapping = {
  backend_mappings: {
    destination: string;
    source: string;
    additional_provider_properties?: MappingAdditionalProviderProperties;
  }[];
  default: string | null;
  disk_mappings:
    | {
        destination: string;
        disk_id: string;
        additional_provider_properties?: MappingAdditionalProviderProperties;
      }[]
    | null;
};

type BaseItem = {
  id: string;
  name: string;
  description?: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  origin_endpoint_id: string;
  destination_endpoint_id: string;
  origin_minion_pool_id: string | null;
  destination_minion_pool_id: string | null;
  instances: string[];
  info: { [prop: string]: MainItemInfo };
  destination_environment: { [prop: string]: any };
  source_environment: { [prop: string]: any };
  transfer_result: { [prop: string]: Instance } | null;
  // replication_count?: number;
  storage_mappings?: StorageMapping | null;
  network_map?: TransferNetworkMap;
  last_execution_status: string;
  user_id: string;
  instance_osmorphing_minion_pool_mappings?: { [instanceName: string]: string };
  user_scripts?: UserScriptData;
  clone_disks: boolean;
  skip_os_morphing: boolean;
};

export type TransferItem = BaseItem & {
  type: "transfer";
  scenario: string;
};

export type UserScriptItem = {
  phase: UserScriptPhase;
  payload: string;
};

export type UserScriptValue = string | UserScriptItem[] | null;

export type UserScriptData = {
  global?: {
    linux?: UserScriptValue;
    windows?: UserScriptValue;
  };
  instances?: {
    [instanceName: string]: UserScriptValue;
  };
};

export type DeploymentItem = BaseItem & {
  type: "deployment";
  transfer_id: string;
  transfer_scenario_type: string;
  deployer_id: string;
};

export type DeploymentItemOptions = DeploymentItem & {
  skip_os_morphing: boolean;
};

export type ActionItem = TransferItem | DeploymentItem;

export type TransferItemDetails = TransferItem & {
  executions: Execution[];
};

export type DeploymentItemDetails = DeploymentItem & {
  tasks: Task[];
};

export type ActionItemDetails = TransferItemDetails | DeploymentItemDetails;

export const getTransferItemTitle = (item: ActionItem | null) => {
  if (!item) {
    return null;
  }
  const { instances, notes } = item;
  let title = notes;
  if (!notes) {
    title = instances[0];
    if (instances.length > 1) {
      title += ` (+${instances.length - 1} more)`;
    }
  }
  return title;
};
