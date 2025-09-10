/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { useState } from "react";
import { Typography } from "@mui/material";

export default function BinaryType(typeStmt: PydanticStatementInput) {
  const [length, setLength] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "length")?.arg
  );
  return (
    <div>
      <Typography>Length</Typography>
      <input
        id="lengthInput"
        type="string"
        value={length}
        onChange={(event) => setLength(event.target.value)}
      />
    </div>
  );
}
