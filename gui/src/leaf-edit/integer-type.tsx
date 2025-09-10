/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { useState } from "react";
import { Typography } from "@mui/material";

export default function IntegerType(typeStmt: PydanticStatementInput) {
  const [range, setRange] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "range")?.arg
  );
  return (
    <div>
      <Typography>Range</Typography>
      <input
        id="rangeInput"
        type="string"
        value={range}
        onChange={(event) => setRange(event.target.value)}
      />
    </div>
  );
}
