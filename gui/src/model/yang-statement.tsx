/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  PydanticPosition,
  PydanticStatementInput,
} from "../pyang/pyangSchemas";
import "./yang-statement.css";
import { extractType } from "./yang-extract-type";
import { useContext } from "react";
import { PortalContext } from "./yang-module";
import { Chip } from "@mui/material";

export interface YangStmts {
  stmtsArray: PydanticStatementInput[] | undefined;
  ownName: string;
  ownType: string;
  ownPos: PydanticPosition;
  prefix: string;
  parentConfigFalse: boolean;
  keys?: string[];
  parentPath: string[];
}

export function YangStatements(stmts: YangStmts) {
  const description = stmts.stmtsArray?.find(
    (s) => s.keyword === "description"
  )?.arg;
  const configStr = stmts.stmtsArray?.find((s) => s.keyword === "config")?.arg;
  const configFalse: boolean =
    stmts.parentConfigFalse ||
    (configStr !== undefined && configStr === "false");
  const presenceStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "presence"
  )?.arg;
  const mustStr = stmts.stmtsArray?.find((s) => s.keyword === "must")?.arg;

  const portalCtx = useContext(PortalContext);

  return (
    <div>
      {presenceStr ? <Chip title="modifier" label="optional" /> : null}
      {mustStr ? <Chip title="modifier" label="guardrail" /> : null}
      <span>&nbsp;{description}</span>
      {stmts.stmtsArray?.map((stmt, idx) => (
        <div key={stmt.pos.line.toString()}>
          {extractType(
            stmt,
            idx,
            configFalse,
            stmts.prefix,
            stmts.parentPath,
            portalCtx.changeStmt,
            portalCtx.changeItemPath,
            portalCtx.openPortal
          )}
        </div>
      ))}
    </div>
  );
}
