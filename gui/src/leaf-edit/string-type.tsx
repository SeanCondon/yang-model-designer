/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  PydanticPosition,
  PydanticStatementInput,
} from "../pyang/pyangSchemas";
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from "@mui/icons-material";
import { FormEvent, useState } from "react";
import { Typography } from "@mui/material";

export default function StringType(typeStmt: PydanticStatementInput) {
  const [length, setLength] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "length")?.arg
  );
  const [pattern, setPattern] = useState(
    typeStmt.substmts?.find((subStmt) => subStmt.keyword === "pattern")?.arg
  );
  const lenStmt = typeStmt.substmts?.find(
    (subStmt) => subStmt.keyword === "length"
  );
  const rangeStmt = typeStmt.substmts?.find(
    (subStmt) => subStmt.keyword === "range"
  );
  return (
    <div>
      <Typography>Length</Typography>
      <input
        id="lengthInput"
        type="string"
        defaultValue={length}
        onChange={(event) => setLength(event.target.value)}
      />
      {lenStmt?.hasError ? <ErrorIcon className="stmt-error" /> : null}
      {lenStmt?.isChanged ? (
        <CheckCircleIcon className="change-marker" />
      ) : null}
      <Typography>Pattern</Typography>
      <input
        id="patternInput"
        type="string"
        defaultValue={pattern}
        onChange={(event) => setPattern(event.target.value)}
      />
      {rangeStmt?.hasError ? <ErrorIcon className="stmt-error" /> : null}
      {rangeStmt?.isChanged ? (
        <CheckCircleIcon className="change-marker" />
      ) : null}
    </div>
  );
}

export function generateStringTypeUpdateStmt(
  submitEvent: FormEvent<unknown>,
  typeReplaceStmt: PydanticStatementInput
) {
  const updatedForm = submitEvent.target as HTMLFormElement;

  const patterneEl = updatedForm.elements.namedItem(
    "stringPattern"
  ) as HTMLSelectElement;
  const lengthEl = updatedForm.elements.namedItem(
    "stringLength"
  ) as HTMLSelectElement;

  if (patterneEl.value !== "") {
    typeReplaceStmt.substmts?.push({
      keyword: "pattern",
      arg: patterneEl.value,
      pos: {
        ref: typeReplaceStmt.pos.ref,
        line: typeReplaceStmt.pos.line + 10000,
      } as PydanticPosition,
    } as PydanticStatementInput);
  }
  if (lengthEl.value !== "") {
    typeReplaceStmt.substmts?.push({
      keyword: "length",
      arg: lengthEl.value,
      pos: {
        ref: typeReplaceStmt.pos.ref,
        line: typeReplaceStmt.pos.line + 10001,
      } as PydanticPosition,
    } as PydanticStatementInput);
  }
}
