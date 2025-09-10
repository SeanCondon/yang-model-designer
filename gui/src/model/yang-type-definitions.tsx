/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { YangStmts } from "./yang-statement";

export function TypeDefinitions(stmts: YangStmts) {
  return (
    <table>
      <thead>
        <tr>
          <td>
            <strong>Type definitions</strong>
          </td>
        </tr>
        <tr>
          <th>Name</th>
          <th>Base</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>
        {stmts.stmtsArray?.map((td) => (
          <tr key={td.pos.line}>
            <td>{td.arg}</td>
            <td>{td.substmts?.find((s) => s.keyword === "type")?.arg}</td>
            <td width="60%">
              {td.substmts?.find((s) => s.keyword === "description")?.arg}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
