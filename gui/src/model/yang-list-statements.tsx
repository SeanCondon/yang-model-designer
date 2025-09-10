/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { YangStmts } from "./yang-statement";
import { extractType } from "./yang-extract-type";
import { Chip } from "@mui/material";

export function YangListStatements(stmts: YangStmts) {
  const keys = stmts.stmtsArray
    ?.find((s) => s.keyword === "key")
    ?.arg.split(" ");
  const description = stmts.stmtsArray?.find(
    (s) => s.keyword === "description"
  )?.arg;
  const minStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "min-elements"
  )?.arg;
  const maxStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "max-elements"
  )?.arg;
  const configStr = stmts.stmtsArray?.find((s) => s.keyword === "config")?.arg;
  const configFalse: boolean =
    stmts.parentConfigFalse ||
    (configStr !== undefined && configStr === "false");

  return (
    <div>
      {minStr ? <Chip title="modifier" label={"min:" + minStr} /> : null}
      {maxStr ? <Chip title="modifier" label={"max:" + maxStr} /> : null}
      <Chip title="modifier" label={"key(s): " + keys} />
      &nbsp;
      <span>{description}</span>
      <ul>
        {stmts.stmtsArray?.map((stmt, idx) => (
          <div key={stmt.pos.line.toString()}>
            {extractType(
              stmt,
              idx,
              configFalse,
              stmts.prefix,
              stmts.parentPath,
              undefined,
              undefined,
              undefined,
              keys
            )}
          </div>
        ))}
      </ul>
    </div>
  );
}
