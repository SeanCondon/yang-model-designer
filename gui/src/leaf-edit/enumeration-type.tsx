/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { Delete } from "@mui/icons-material";
import { useState } from "react";
import { Button, Typography } from "@mui/material";

export default function EnumerationType(typeStmt: PydanticStatementInput) {
  const [newEnum, setNewEnum] = useState<string>("");
  const [maxIdx, setMaxIdx] = useState(0);
  const [enumNames, setEnumNames] = useState(() => {
    const enumSubStmts = typeStmt.substmts?.filter(
      (subStmt) => subStmt.keyword === "enum"
    );
    if (enumSubStmts) {
      return enumSubStmts.map((ss) => ss.arg);
    }
    return [] as string[];
  });
  const [enumValues, setEnumValues] = useState(() => {
    const enumSubStmts = typeStmt.substmts?.filter(
      (subStmt) => subStmt.keyword === "enum"
    );
    if (enumSubStmts) {
      return enumSubStmts.map((ss) => {
        const valueSS = ss.substmts?.find((ss1) => ss1.keyword === "value");
        if (valueSS) {
          const intValue = parseInt(valueSS.arg, 10);
          if (!isNaN(intValue) && intValue > maxIdx) {
            setMaxIdx(intValue);
          }
          return valueSS.arg;
        }
        return "";
      });
    }
    return [] as string[];
  });
  const [enumDescriptions, setEnumDescriptions] = useState(() => {
    const enumSubStmts = typeStmt.substmts?.filter(
      (subStmt) => subStmt.keyword === "enum"
    );
    if (enumSubStmts) {
      return enumSubStmts.map((ss) => {
        const descriptionSS = ss.substmts?.find(
          (ss1) => ss1.keyword === "description"
        );
        return descriptionSS ? descriptionSS.arg : "";
      });
    }
    return [] as string[];
  });
  return (
    <div>
      <Typography>Enums ({enumNames?.length})</Typography>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Value</th>
            <th>Description</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {enumNames?.map((enumName, idx) => (
            <tr key={idx}>
              <td>
                <input
                  value={enumName}
                  id={"enumEnumInput-" + idx}
                  type="string"
                  readOnly
                />
              </td>
              <td>
                <input
                  value={enumValues[idx]}
                  type="number"
                  id={"valueEnumInput-" + idx}
                  onChange={(changeEvent) => {
                    const updatedValues = [...enumValues];
                    updatedValues[idx] = changeEvent.target.value;
                    setEnumValues(updatedValues);
                  }}
                />
              </td>
              <td>
                <textarea
                  value={enumDescriptions[idx]}
                  id={"descriptionEnumInput-" + idx}
                  placeholder="please add a description"
                  onChange={(changeEvent) => {
                    const updatedDescriptions = [...enumDescriptions];
                    updatedDescriptions[idx] = changeEvent.target.value;
                    setEnumDescriptions(updatedDescriptions);
                  }}
                />
              </td>
              <td>
                <Delete
                  onClick={() => {
                    setEnumValues(
                      enumValues.slice(0, idx).concat(enumValues.slice(idx + 1))
                    );
                    setEnumDescriptions(
                      enumDescriptions
                        .slice(0, idx)
                        .concat(enumDescriptions.slice(idx + 1))
                    );
                    setEnumNames(
                      enumNames.slice(0, idx).concat(enumNames.slice(idx + 1))
                    );
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>
              <Button
                onClick={() => {
                  if (newEnum.length === 0) return;
                  setEnumNames((result) => [...enumNames, newEnum]);
                  setEnumValues((result) => [...enumValues, "" + (maxIdx + 1)]);
                  setEnumDescriptions((result) => [...enumDescriptions, ""]);
                  setNewEnum("");
                  setMaxIdx(maxIdx + 1);
                }}
              >
                Add enum
              </Button>
              <input
                id="newEnumName"
                type="text"
                value={newEnum}
                placeholder="enter a new enum name"
                onChange={(changeEvent) => setNewEnum(changeEvent.target.value)}
              />
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
