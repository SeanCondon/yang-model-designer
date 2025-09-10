/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { useState } from "react";
import { Typography } from "@mui/material";

export default function LeafrefType(typeStmt: PydanticStatementInput) {
  const [path, setPath] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "path")?.arg
  );
  return (
    <div>
      <Typography>Length</Typography>
      <input
        id="pathInput"
        type="string"
        value={path}
        onChange={(event) => setPath(event.target.value)}
      />
    </div>
  );
}
