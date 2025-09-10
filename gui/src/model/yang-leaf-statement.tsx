/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { YangStmts } from "./yang-statement";
import { PortalContext } from "./yang-module";
import { SyntheticEvent, useContext } from "react";
import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { ChangeIcons } from "./change-icons";
import { Chip } from "@mui/material";

export function YangLeafStatements(stmts: YangStmts) {
  const description = stmts.stmtsArray?.find(
    (s) => s.keyword === "description"
  )?.arg;
  const type = stmts.stmtsArray?.find((s) => s.keyword === "type");
  const configStr = stmts.stmtsArray?.find((s) => s.keyword === "config")?.arg;
  const mandatoryStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "mandatory"
  )?.arg;
  const defaultStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "default"
  )?.arg;
  const unitsStr = stmts.stmtsArray?.find((s) => s.keyword === "units")?.arg;
  const mustStr = stmts.stmtsArray?.find((s) => s.keyword === "must")?.arg;
  const isKey = stmts.keys?.includes(stmts.ownName);
  const leafEditCtx = useContext(PortalContext);

  return (
    <div>
      <Chip title="model type" label={stmts.ownType} variant="outlined" />
      <span
        onClick={(event) => {
          leafEditCtx.changeStmt({
            keyword: stmts.ownType,
            arg: stmts.ownName,
            pos: stmts.ownPos,
            substmts: stmts.stmtsArray,
          } as PydanticStatementInput);
          leafEditCtx.changeItemPath(stmts.parentPath);
          leafEditCtx.openPortal({
            target: event.target,
            currentTarget: event.target,
          } as SyntheticEvent);
        }}
      >
        {mandatoryTag(
          stmts.parentConfigFalse,
          configStr,
          isKey,
          mandatoryStr,
          defaultStr
        )}
        {unitsStr ? (
          <Chip title="modifier" label={"units: " + unitsStr} />
        ) : null}
        {mustStr ? <Chip title="modifier" label="guardrail" /> : null}
      </span>
      <Chip
        title={String(type?.isChanged)}
        label={type ? type.arg : ""}
        onClick={(event) => {
          leafEditCtx.changeStmt(type ? type : ({} as PydanticStatementInput));
          leafEditCtx.changeItemPath(stmts.parentPath);
          leafEditCtx.openPortal({
            target: event.target,
            currentTarget: event.target,
          } as SyntheticEvent);
        }}
        color="secondary"
      />
      {type ? (
        <ChangeIcons
          keyword={type.keyword}
          arg={type.arg}
          isChanged={type.isChanged}
          hasError={type.hasError}
          errorDetail={type.errorDetail}
          pos={type.pos}
        />
      ) : null}
      <br />
      <span>{description}</span>
    </div>
  );
}

function symbolForType(typeName: string | undefined) {
  switch (typeName) {
    case "string":
    case "inet:uri":
    case "yt:yang-identifier":
      return "letters-circle";
    case "boolean":
      return "check";
    case "uint8":
    case "decimal64":
      return "digits-circle";
    case "yt:date-and-time":
      return "time";
    case "leafref":
      return "external-link";
    default:
      return "tag";
  }
}

function mandatoryTag(
  parentConfigFalse: boolean,
  configStr?: string,
  isKey?: boolean,
  mandatoryStr?: string,
  defaultStr?: string
) {
  if (isKey) {
    return <Chip title="modifier" label="key" />;
  } else if (mandatoryStr) {
    return <Chip title="modifier" label="required" />;
  } else if (defaultStr) {
    return <Chip title="modifier" label={"default: " + defaultStr} />;
  } else if (parentConfigFalse || configStr) {
    return <Chip title="modifier" label="readonly" />;
  }
  return <Chip title="modifier" label="optional" />;
}
