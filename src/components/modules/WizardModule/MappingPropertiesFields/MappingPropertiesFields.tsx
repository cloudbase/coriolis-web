/*
Copyright (C) 2026  Cloudbase Solutions SRL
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

import React from "react";
import styled from "styled-components";

import { ThemePalette, ThemeProps } from "@src/components/Theme";
import FieldInput from "@src/components/ui/FieldInput";
import ToggleButtonBar from "@src/components/ui/ToggleButtonBar";
import LabelDictionary from "@src/utils/LabelDictionary";
import {
  getMappingPropertiesLines,
  MappingAdditionalProviderProperties,
  MappingPropertyField,
} from "@src/@types/Network";

const Fields = styled.div<any>`
  display: flex;
  flex-direction: column;
  > div {
    margin-bottom: 16px;
    &:last-child {
      margin-bottom: 0;
    }
  }
`;
const OtherProperties = styled.div<any>`
  font-size: 12px;
  color: ${ThemePalette.grayscale[5]};
  word-break: break-word;
`;
const ToggleWrapper = styled.div<any>`
  display: flex;
  justify-content: center;
  margin-bottom: 32px;
`;

// Renders the same "Simple" / "Advanced" toggle as the options screens. The
// mapping properties are only shown in the "Advanced" mode.
export const MappingPropertiesToggle = (props: {
  advanced: boolean;
  onChange: (advanced: boolean) => void;
}) => (
  <ToggleWrapper>
    <ToggleButtonBar
      items={[
        { label: "Simple", value: "simple" },
        { label: "Advanced", value: "advanced" },
      ]}
      selectedValue={props.advanced ? "advanced" : "simple"}
      onChange={item => {
        props.onChange(item.value === "advanced");
      }}
    />
  </ToggleWrapper>
);

type Props = {
  fields: MappingPropertyField[];
  properties: MappingAdditionalProviderProperties | null | undefined;
  disabled?: boolean;
  layout?: "modal" | "page";
  onChange: (properties: MappingAdditionalProviderProperties) => void;
};

// Renders an option field for each mapping property supported by the
// destination provider. Leaving a field unset removes the property from the
// mapping, so the provider falls back to its other configuration sources.
// Properties which are not supported by the provider (e.g. set through the
// API) are kept and only displayed.
const MappingPropertiesFields = (props: Props) => {
  const properties = props.properties || {};

  const handleChange = (name: string, value: any) => {
    const newProperties = { ...properties };
    if (value == null) {
      delete newProperties[name];
    } else {
      newProperties[name] = value;
    }
    props.onChange(newProperties);
  };

  const otherProperties: MappingAdditionalProviderProperties = {};
  Object.keys(properties)
    .filter(name => !props.fields.find(f => f.name === name))
    .forEach(name => {
      otherProperties[name] = properties[name];
    });
  const otherPropertiesLines = getMappingPropertiesLines(otherProperties);

  return (
    <Fields>
      {props.fields.map(field => {
        const value =
          properties[field.name] != null
            ? String(properties[field.name])
            : null;
        const values = [...field.values];
        if (value != null && !values.includes(value)) {
          values.push(value);
        }
        return (
          <FieldInput
            key={field.name}
            layout={props.layout || "page"}
            name={field.name}
            type="string"
            label={LabelDictionary.get(field.name)}
            description="If not set, the provider's default is used."
            enum={values}
            addNullValue
            value={value}
            disabled={props.disabled}
            width={ThemeProps.inputSizes.large.width}
            onChange={newValue => {
              handleChange(field.name, newValue);
            }}
          />
        );
      })}
      {otherPropertiesLines.length ? (
        <OtherProperties>{otherPropertiesLines.join(", ")}</OtherProperties>
      ) : null}
    </Fields>
  );
};

export default MappingPropertiesFields;
