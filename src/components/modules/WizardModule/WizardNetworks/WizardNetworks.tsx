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

import { observer } from "mobx-react";
import React from "react";
import styled from "styled-components";

import { Instance, InstanceUtils, Nic as NicType } from "@src/@types/Instance";
import { ThemePalette, ThemeProps } from "@src/components/Theme";
import AutocompleteDropdown from "@src/components/ui/Dropdowns/AutocompleteDropdown";
import Dropdown from "@src/components/ui/Dropdowns/Dropdown";
import StatusImage from "@src/components/ui/StatusComponents/StatusImage";

import arrowImage from "./images/arrow.svg";
import bigNetworkImage from "./images/network-big.svg";
import networkImage from "./images/network.svg";

import MappingPropertiesFields, {
  MappingPropertiesToggle,
} from "@src/components/modules/WizardModule/MappingPropertiesFields";
import type {
  MappingAdditionalProviderProperties,
  MappingPropertyField,
  Network,
  NetworkMap,
  SecurityGroup,
} from "@src/@types/Network";

const Wrapper = styled.div<any>`
  width: 100%;
  display: flex;
  justify-content: center;
`;
const LoadingWrapper = styled.div<any>`
  margin-top: 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
`;
const LoadingText = styled.div<any>`
  margin-top: 38px;
  font-size: 18px;
`;
const NicsWrapper = styled.div<any>`
  display: flex;
  flex-direction: column;
  width: 100%;
`;
const Nic = styled.div<any>`
  display: flex;
  align-items: center;
  border-top: 1px solid ${ThemePalette.grayscale[1]};
  padding: 16px 0;

  &:last-child {
    border-bottom: 1px solid ${ThemePalette.grayscale[1]};
  }
`;
const NetworkImage = styled.div<any>`
  ${ThemeProps.exactSize("48px")}
  background: url('${networkImage}') center no-repeat;
  margin-right: 16px;
`;
const NetworkTitle = styled.div<any>`
  width: ${props => props.width}px;
`;
const NetworkName = styled.div<any>`
  font-size: 16px;
`;
const NetworkSubtitle = styled.div<any>`
  font-size: 12px;
  color: ${ThemePalette.grayscale[5]};
  margin-top: 1px;
  word-break: break-word;
`;
const ArrowImage = styled.div<any>`
  min-width: 32px;
  ${ThemeProps.exactHeight("16px")}
  background: url('${arrowImage}') center no-repeat;
  flex-grow: 1;
  margin-right: 16px;
`;
const NoNicsMessage = styled.div<any>`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 64px;
  width: 440px;
`;
const BigNetworkImage = styled.div<any>`
  margin-bottom: 46px;
  ${ThemeProps.exactSize("96px")}
  background: url('${bigNetworkImage}') center no-repeat;
`;
const NoNicsTitle = styled.div<any>`
  margin-bottom: 10px;
  font-size: 18px;
`;
const NoNicsSubtitle = styled.div<any>`
  color: ${ThemePalette.grayscale[4]};
  text-align: center;
`;
const Dropdowns = styled.div<any>`
  > div {
    margin-bottom: 16px;
    &:last-child {
      margin-bottom: 0;
    }
  }
`;
export type WizardNetworksChangeObject = {
  nic: NicType;
  network: Network;
  securityGroups?: SecurityGroup[];
  portKey?: string | null;
  additionalProviderProperties?: MappingAdditionalProviderProperties | null;
};
type Props = {
  loading: boolean;
  loadingInstancesDetails: boolean;
  networks: Network[];
  instancesDetails: Instance[];
  selectedNetworks?: NetworkMap[] | null;
  onChange: (changeObject: WizardNetworksChangeObject) => void;
  // The network mapping properties supported by the destination provider.
  propertyFields?: MappingPropertyField[];
  layout?: "modal" | "page";
  style?: any;
  titleWidth?: number;
};
type State = {
  // `null` until the user toggles the mode, in which case the "Advanced"
  // mode is used only if some mappings already have properties.
  advanced: boolean | null;
};
@observer
class WizardNetworks extends React.Component<Props, State> {
  state: State = {
    advanced: null,
  };

  hasMappingProperties() {
    return Boolean(
      this.props.selectedNetworks?.some(
        m => Object.keys(m.targetAdditionalProviderProperties || {}).length,
      ),
    );
  }

  isAdvanced() {
    return this.state.advanced ?? this.hasMappingProperties();
  }

  renderPropertiesToggle() {
    if (!this.props.propertyFields?.length && !this.hasMappingProperties()) {
      return null;
    }
    return (
      <MappingPropertiesToggle
        advanced={this.isAdvanced()}
        onChange={advanced => {
          this.setState({ advanced });
        }}
      />
    );
  }

  isLoading() {
    return this.props.loadingInstancesDetails;
  }

  renderLoading() {
    if (!this.isLoading()) {
      return null;
    }

    return (
      <LoadingWrapper>
        <StatusImage loading />
        <LoadingText>Loading networks...</LoadingText>
      </LoadingWrapper>
    );
  }

  renderNoNics() {
    return (
      <NoNicsMessage>
        <BigNetworkImage />
        <NoNicsTitle>No networks were found</NoNicsTitle>
        <NoNicsSubtitle>
          We could not find any Networks attached to the selected Instances.
          Coriolis will skip this step.
        </NoNicsSubtitle>
      </NoNicsMessage>
    );
  }

  renderNetworksDropdown(
    selectedNetwork: NetworkMap | null | undefined,
    nic: NicType,
  ) {
    return this.props.networks.length > 10 ? (
      <AutocompleteDropdown
        width={ThemeProps.inputSizes.large.width}
        selectedItem={selectedNetwork?.targetNetwork || null}
        items={this.props.networks}
        onChange={(network: Network) => {
          this.props.onChange({
            nic,
            network,
            additionalProviderProperties:
              selectedNetwork?.targetAdditionalProviderProperties,
          });
        }}
        labelField="name"
        valueField="id"
      />
    ) : (
      <Dropdown
        width={ThemeProps.inputSizes.large.width}
        centered
        noSelectionMessage="Select Network"
        noItemsMessage={
          this.props.loading ? "Loading ..." : "No networks found"
        }
        selectedItem={selectedNetwork?.targetNetwork || null}
        items={this.props.networks}
        labelField="name"
        valueField="id"
        onChange={(network: Network) => {
          this.props.onChange({
            nic,
            network,
            additionalProviderProperties:
              selectedNetwork?.targetAdditionalProviderProperties,
          });
        }}
      />
    );
  }

  renderSecGroupsDropdown(
    selectedNetwork: NetworkMap | null | undefined,
    nic: NicType,
  ) {
    const MAX_SELECTED_GROUPS = 5;
    const hasSecurityGroups = Boolean(
      this.props.networks.find(n => n.security_groups?.length),
    );
    const securityGroups = selectedNetwork?.targetNetwork?.security_groups;
    let selectedSecGroups: SecurityGroup[] =
      selectedNetwork?.targetSecurityGroups || [];
    return hasSecurityGroups && this.props.networks.length ? (
      <Dropdown
        width={ThemeProps.inputSizes.large.width}
        noSelectionMessage="Select Security Groups"
        noItemsMessage="Select Security Groups"
        multipleSelection
        centered
        disabled={!securityGroups || securityGroups.length === 0}
        items={securityGroups || []}
        selectedItems={selectedSecGroups}
        labelField="name"
        valueField="id"
        onChange={(item: any) => {
          if (
            selectedSecGroups.find((i: any) =>
              i.id && item.id ? i.id === item.id : i === item,
            )
          ) {
            selectedSecGroups = selectedSecGroups.filter((i: any) =>
              i.id && item.id ? i.id !== item.id : i !== item,
            );
          } else {
            selectedSecGroups = [...selectedSecGroups, item];
          }
          if (!selectedNetwork) {
            return;
          }
          if (selectedSecGroups.length > MAX_SELECTED_GROUPS) {
            selectedSecGroups.splice(MAX_SELECTED_GROUPS - 1, 1);
          }
          this.props.onChange({
            nic,
            network: selectedNetwork.targetNetwork!,
            securityGroups: selectedSecGroups,
            additionalProviderProperties:
              selectedNetwork.targetAdditionalProviderProperties,
          });
        }}
      />
    ) : null;
  }

  renderPropertiesFields(
    selectedNetwork: NetworkMap | null | undefined,
    nic: NicType,
  ) {
    const propertyFields = this.props.propertyFields || [];
    const properties = selectedNetwork?.targetAdditionalProviderProperties;
    if (
      !this.isAdvanced() ||
      (!propertyFields.length && !Object.keys(properties || {}).length)
    ) {
      return null;
    }
    return (
      <MappingPropertiesFields
        fields={propertyFields}
        properties={properties}
        layout={this.props.layout}
        disabled={!selectedNetwork?.targetNetwork}
        onChange={newProperties => {
          if (!selectedNetwork?.targetNetwork) {
            return;
          }
          this.props.onChange({
            nic,
            network: selectedNetwork.targetNetwork,
            securityGroups: selectedNetwork.targetSecurityGroups || undefined,
            portKey: selectedNetwork.targetPortKey,
            additionalProviderProperties: newProperties,
          });
        }}
      />
    );
  }

  // renderPortKeysDropdown(selectedNetwork: NetworkMap | null | undefined, nic: NicType) {
  //   const portKeys = selectedNetwork?.targetNetwork?.port_keys
  //   if (!portKeys || !portKeys.length || !this.props.networks.length) {
  //     return null
  //   }
  //   type DropdownItem = { label: string, value: string | null }
  //   const portKeysDict: DropdownItem[] = portKeys.map(p => ({
  //     label: p,
  //     value: p,
  //   }))
  //   portKeysDict.unshift({ label: 'Choose Port Key', value: null })

  //   const selectedPortKey: string | null = selectedNetwork?.targetPortKey || null
  //   return (
  //     <Dropdown
  //       width={ThemeProps.inputSizes.large.width}
  //       noSelectionMessage="Choose Port Key"
  //       centered
  //       items={portKeysDict}
  //       selectedItem={selectedPortKey}
  //       onChange={(item: DropdownItem) => {
  //         this.props.onChange({ nic, network: selectedNetwork!.targetNetwork!, portKey: item.value })
  //       }}
  //     />
  //   )
  // }

  renderNics() {
    if (this.isLoading()) {
      return null;
    }
    let nics: NicType[] = [];
    this.props.instancesDetails.forEach(instance => {
      if (!instance.devices?.nics) {
        return;
      }
      instance.devices.nics.forEach(nic => {
        if (nics.find(n => n.network_name === nic.network_name)) {
          return;
        }
        nics.push(nic);
      });
    });

    if (nics.length === 0 && this.props.selectedNetworks?.length) {
      nics = this.props.selectedNetworks.map(n => n.sourceNic);
    }

    if (nics.length === 0) {
      return this.renderNoNics();
    }

    return (
      <NicsWrapper>
        {this.renderPropertiesToggle()}
        {nics.map(nic => {
          const connectedToInstances = this.props.instancesDetails
            .filter(i => {
              if (!i.devices || !i.devices.nics) {
                return false;
              }
              if (
                i.devices.nics.find(n => n.network_name === nic.network_name)
              ) {
                return true;
              }
              return false;
            })
            .map(
              instance =>
                `${instance.name} (${InstanceUtils.shortenId(
                  instance.instance_name || instance.id,
                )})`,
            );

          const selectedNetwork = this.props.selectedNetworks?.find(
            n => n.sourceNic.network_name === nic.network_name,
          );
          return (
            <Nic key={nic.id}>
              <NetworkImage />
              <NetworkTitle width={this.props.titleWidth || 320}>
                <NetworkName>{nic.network_name}</NetworkName>
                {connectedToInstances.length ? (
                  <NetworkSubtitle>
                    {`Connected to ${connectedToInstances.join(", ")}`}
                  </NetworkSubtitle>
                ) : null}
              </NetworkTitle>
              <ArrowImage />
              <Dropdowns>
                {this.renderNetworksDropdown(selectedNetwork, nic)}
                {this.renderSecGroupsDropdown(selectedNetwork, nic)}
                {/* {this.renderPortKeysDropdown(selectedNetwork, nic)} */}
                {this.renderPropertiesFields(selectedNetwork, nic)}
              </Dropdowns>
            </Nic>
          );
        })}
      </NicsWrapper>
    );
  }

  render() {
    return (
      <Wrapper style={this.props.style}>
        {this.renderLoading()}
        {this.renderNics()}
      </Wrapper>
    );
  }
}

export default WizardNetworks;
