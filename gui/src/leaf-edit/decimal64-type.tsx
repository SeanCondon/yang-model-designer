/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { useState } from "react";
import { Typography } from "@mui/material";

export default function Decimal64Type(typeStmt: PydanticStatementInput) {
  const [digits, setDigits] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "fraction-digits")
      ? typeStmt.substmts?.find(
          (subStmt) => subStmt.keyword === "fraction-digits"
        )?.arg
      : 2
  );
  const [range, setRange] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "range")?.arg
  );
  return (
    <div>
      <Typography>Digits</Typography>
      <input
        id="fraction-digitsInput"
        type="number"
        value={digits}
        onChange={(event) => setDigits(event.target.value)}
      />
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
