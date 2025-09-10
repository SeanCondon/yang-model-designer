/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Container, render } from "react-dom";
import { YangStmts } from "./yang-statement";
import { TypeDefinitions } from "./yang-type-definitions";
import { PydanticPosition } from "../pyang/pyangSchemas";

let container: Container | null = null;
beforeEach(() => {
  // setup a DOM element as a render target
  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  // cleanup on exiting
  // unmountComponentAtNode(container?);
  container = null;
});

it("renders type defintion data", async () => {
  const testTypeDef: YangStmts = {
    stmtsArray: undefined,
    ownName: "Test1",
    ownType: "leaf",
    ownPos: { ref: "test", line: 123 } as PydanticPosition,
    prefix: "test",
    parentConfigFalse: true,
    parentPath: [],
  };

  render(
    <TypeDefinitions
      ownName={testTypeDef.ownName}
      ownType={testTypeDef.ownType}
      ownPos={testTypeDef.ownPos}
      parentConfigFalse={testTypeDef.parentConfigFalse}
      prefix={testTypeDef.prefix}
      stmtsArray={testTypeDef.stmtsArray}
      parentPath={testTypeDef.parentPath}
    />,
    container
  );

  expect(container?.textContent).toBe("Type definitionsNameBaseDescription");
});
