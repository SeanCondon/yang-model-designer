/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { YangStmts } from "./yang-statement";
import { TypeDefinitions } from "./yang-type-definitions";
import { extractType } from "./yang-extract-type";
import { useContext } from "react";
import { PortalContext } from "./yang-module";
import { Chip, List, ListItemText } from "@mui/material";

export function YangModuleStatements(stmts: YangStmts) {
  const description = stmts.stmtsArray?.find(
    (s) => s.keyword === "description"
  )?.arg;
  let prefixStr = stmts.stmtsArray?.find((s) => s.keyword === "prefix")?.arg;
  const belongsToStmt = stmts.stmtsArray?.find(
    (s) => s.keyword === "belongs-to"
  );
  let prefix = stmts.prefix;
  if (stmts.ownType === "module") {
    prefix = prefixStr ? prefixStr : "???";
  } else if (stmts.ownType === "submodule" && belongsToStmt) {
    prefixStr = belongsToStmt?.substmts?.find(
      (s) => s.keyword === "prefix"
    )?.arg;
    prefix = prefixStr ? prefixStr : "???";
  }
  const namespaceStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "namespace"
  )?.arg;
  const organizationStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "organization"
  )?.arg;
  const contactStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "contact"
  )?.arg;
  const belongsToStr = stmts.stmtsArray?.find(
    (s) => s.keyword === "belongs-to"
  )?.arg;
  const imports = stmts.stmtsArray?.filter((s) => s.keyword === "import");
  const includes = stmts.stmtsArray?.filter((s) => s.keyword === "include");
  const revisions = stmts.stmtsArray?.filter((s) => s.keyword === "revision");

  const portalCtx = useContext(PortalContext);

  return (
    <div>
      {prefixStr ? (
        <Chip title="modifier" label={"prefix: " + prefixStr} />
      ) : null}
      {namespaceStr ? (
        <Chip title="modifier" label={"ns: " + namespaceStr} />
      ) : null}
      {organizationStr ? (
        <Chip title="modifier" label={"org: " + organizationStr} />
      ) : null}
      {contactStr ? (
        <Chip title="modifier" label={"contact: " + contactStr} />
      ) : null}
      {belongsToStr ? (
        <Chip title="modifier" label={"belongs to: " + belongsToStr} />
      ) : null}
      <br />
      <table>
        <thead>
          <tr>
            <th>Revisions</th>
            <th>Imports</th>
            <th>Includes</th>
          </tr>
        </thead>
        <tbody id="module-header-table-body">
          <tr id="module-header-table-row-only">
            <td>
              <List>
                {revisions?.map((rev, idx) => {
                  const desc = rev.substmts?.find(
                    (s) => s.keyword === "description"
                  )?.arg;
                  return (
                    <ListItemText key={rev.pos.line}>
                      <strong>{rev.arg}</strong>: {desc}
                    </ListItemText>
                  );
                })}
              </List>
            </td>
            <td>
              <List>
                {imports?.map((imp, idx) => {
                  const prefix = imp.substmts?.find(
                    (s) => s.keyword === "prefix"
                  )?.arg;
                  return (
                    <ListItemText key={imp.pos.line}>
                      {imp.arg} as&nbsp;<strong>{prefix}</strong>
                    </ListItemText>
                  );
                })}
              </List>
            </td>
            <td>
              <List>
                {includes?.map((inc, idx) => {
                  return (
                    <ListItemText key={inc.pos.line}>{inc.arg}</ListItemText>
                  );
                })}
              </List>
            </td>
          </tr>
        </tbody>
      </table>
      <span>{description}</span>
      {stmts.stmtsArray?.some((s) => s.keyword === "typedef") ? (
        <TypeDefinitions
          stmtsArray={stmts.stmtsArray?.filter((s) => s.keyword === "typedef")}
          ownName={stmts.ownName}
          ownType={stmts.ownType}
          ownPos={stmts.ownPos}
          prefix={prefix}
          parentConfigFalse={false}
          parentPath={stmts.parentPath}
        />
      ) : null}
      {stmts.stmtsArray?.map((stmt, idx) => (
        <div key={stmt.pos.line.toString()}>
          {extractType(
            stmt,
            idx,
            false,
            prefix,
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
