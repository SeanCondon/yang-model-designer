/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { YangStatements } from "./yang-statement";
import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { YangLeafStatements } from "./yang-leaf-statement";
import { YangListStatements } from "./yang-list-statements";
import { YangModuleStatements } from "./yang-module-statement";
import React, { SyntheticEvent } from "react";
import { Add as AddIcon, Error as ErrorIcon } from "@mui/icons-material";
import { Button, Chip } from "@mui/material";
import { Link } from "react-router-dom";

export function extractType(
  stmt: PydanticStatementInput,
  index: number,
  configFalse: boolean,
  prefix: string,
  parentPath: string[],
  changeStmt?: (stmt: PydanticStatementInput) => void,
  changeItemPath?: (path: string[]) => void,
  openPortal?: (event: SyntheticEvent) => void,
  keys?: string[]
) {
  switch (stmt.keyword) {
    case "reference":
      return stmt.keyword + ": " + stmt.arg;
    case "augment":
    case "container":
    case "grouping":
      return (
        <div
          className={stmt.keyword}
          id={stmt.keyword + "-" + prefix + ":" + stmt.arg}
        >
          <span>
            <strong>{stmt.arg}</strong>
          </span>
          <Chip title="model type" label={stmt.keyword} />
          <YangStatements
            stmtsArray={stmt.substmts}
            ownName={stmt.arg}
            ownType={stmt.keyword}
            ownPos={stmt.pos}
            prefix={prefix}
            parentConfigFalse={configFalse}
            parentPath={[...parentPath, stmt.keyword + ":" + stmt.arg]}
          />
          <Button title="Add child" className="add-button">
            <AddIcon
              className="add-icon"
              onClick={(event) => {
                if (changeStmt) {
                  changeStmt({
                    keyword: stmt.keyword,
                    arg: stmt.arg,
                    pos: stmt.pos,
                  } as PydanticStatementInput);
                }
                if (changeItemPath) {
                  changeItemPath([
                    ...parentPath,
                    stmt.keyword + ":" + stmt.arg,
                  ]);
                }
                if (openPortal) {
                  openPortal({
                    target: event.target,
                    currentTarget: event.target,
                  } as SyntheticEvent);
                }
                console.log(
                  "set the portal context to",
                  stmt.keyword,
                  stmt.arg
                );
              }}
            />
          </Button>
        </div>
      );
    case "leaf":
    case "leaf-list":
      return (
        <li
          className={stmt.keyword}
          id={stmt.keyword + "-" + prefix + ":" + stmt.arg}
        >
          <span>
            <strong>{stmt.arg}</strong>
          </span>
          <YangLeafStatements
            stmtsArray={stmt.substmts}
            keys={keys}
            ownName={stmt.arg}
            ownPos={stmt.pos}
            ownType={stmt.keyword}
            prefix={prefix}
            parentConfigFalse={configFalse}
            parentPath={[...parentPath, stmt.keyword + ":" + stmt.arg]}
          />
        </li>
      );
    case "list":
      return (
        <li
          className={stmt.keyword}
          id={stmt.keyword + "-" + prefix + ":" + stmt.arg}
        >
          <span>
            <strong>{stmt.arg}</strong>
          </span>
          <Chip title="model type" label={stmt.keyword} variant="outlined" />
          <YangListStatements
            stmtsArray={stmt.substmts}
            ownName={stmt.arg}
            ownType={stmt.keyword}
            ownPos={stmt.pos}
            prefix={prefix}
            parentConfigFalse={configFalse}
            parentPath={[...parentPath, stmt.keyword + ":" + stmt.arg]}
          />
        </li>
      );
    case "submodule":
    case "module":
      return (
        <div
          className={stmt.keyword}
          id={stmt.keyword + "-" + prefix + ":" + stmt.arg}
        >
          <span>
            <strong>{stmt.arg}</strong>
          </span>
          <Chip title="model type" label={stmt.keyword} variant="outlined" />
          <YangModuleStatements
            stmtsArray={stmt.substmts}
            ownName={stmt.arg}
            ownType={stmt.keyword}
            ownPos={stmt.pos}
            prefix={prefix}
            parentConfigFalse={configFalse}
            parentPath={[...parentPath]}
          />
        </div>
      );
    case "uses":
      return (
        <div>
          Reuse:{" "}
          <Link to={"#grouping-" + prefix + ":" + stmt.arg}>{stmt.arg}</Link>
        </div>
      );
    case "belongs-to":
    case "config":
    case "contact":
    case "default":
    case "description":
    case "import":
    case "include":
    case "key":
    case "mandatory":
    case "max-elements":
    case "min-elements":
    case "must":
    case "namespace":
    case "organization":
    case "prefix":
    case "presence":
    case "revision":
    case "type":
    case "typedef":
    case "units":
      // Ignored
      return null;
    default:
      return (
        <div>
          Unhandled {stmt.keyword}:{stmt.arg}
          <ErrorIcon className="stmt-error" />
        </div>
      );
  }
}
