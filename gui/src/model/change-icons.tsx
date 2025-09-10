/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticStatementInput } from "../pyang/pyangSchemas";
import { Error as ErrorIcon, Edit as EditIcon } from "@mui/icons-material";

export function ChangeIcons(stmt: PydanticStatementInput) {
  return (
    <span>
      {stmt?.hasError ? <ErrorIcon className="stmt-error" /> : null}
      {stmt?.isChanged ? <EditIcon className="change-marker" /> : null}
    </span>
  );
}
