/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PortalContext } from "../model/yang-module";
import "./yang-stmt-add.css";
import { Button, TextField } from "@mui/material";
import { FormEvent, SyntheticEvent } from "react";
import {
  PydanticPosition,
  PydanticPyangErrors,
  PydanticStatementInput,
} from "../pyang/pyangSchemas";
import {
  ReplaceYangStatementInModuleModuleModuleIdRevisionReplacePostError,
  useReplaceYangStatementInModuleModuleModuleIdRevisionReplacePost,
} from "../pyang/pyangComponents";
import { increment as changeIncrement } from "../store/changeSlice";
import { addError, reset as errorReset } from "../store/errorSlice";
import { useDispatch } from "react-redux";

export default function YangStmtAdd() {
  const dispatch = useDispatch();

  const changeObject =
    useReplaceYangStatementInModuleModuleModuleIdRevisionReplacePost({
      onSuccess: (data) => {
        dispatch(changeIncrement());
        dispatch(errorReset());
        console.log("push completed", data.errors);
      },
      onError: (
        error: ReplaceYangStatementInModuleModuleModuleIdRevisionReplacePostError
      ) => {
        const payloadObj = JSON.parse(
          error.payload.toString()
        ) as PydanticPyangErrors;
        if (payloadObj.errors) {
          payloadObj.errors.forEach((err) => {
            dispatch(addError(err));
          });
        }
        dispatch(changeIncrement());
        console.warn("error pushing update", error.status, payloadObj);
      },
    });

  return (
    <div id="yangStmtAddPanel">
      <PortalContext.Consumer>
        {({
          yangStmt: yangAddLocal,
          itemPath: pathLocal,
          metaInfo: metaInfoLocal,
          closePortal: portalCloserLocal,
        }) => (
          <form
            name="yangAddForm"
            onSubmit={(event) => {
              event.preventDefault();
              const yangAddStmt = generateYangAddStmt(event, yangAddLocal.pos);
              const updatedPath = [
                ...pathLocal,
                yangAddStmt.keyword + ":" + yangAddStmt.arg,
              ];
              changeObject.mutate({
                queryParams: {
                  pyang_context_id: metaInfoLocal.pyang_context_id,
                  statement_path: "^" + updatedPath.join("^"),
                },
                pathParams: {
                  moduleId: metaInfoLocal.moduleId,
                  revision: metaInfoLocal.revision,
                },
                body: yangAddStmt,
              });
              // slight delay before we close the portal, so that form can submit
              setTimeout(() => portalCloserLocal(event), 200);
            }}
          >
            <p>Add a child to </p>
            <h3>
              {yangAddLocal.keyword}: {yangAddLocal.arg}
            </h3>
            <select id="selectType" defaultValue="leaf">
              <option value="leaf">Leaf</option>
              <option value="leaf-list">Leaf list</option>
              {/* TODO add back in other options */}
              {/*<option value="container">Container</option>*/}
              {/*<option value="list">List</option>*/}
            </select>
            <br />
            <TextField
              id="nameOfNewItem"
              placeholder="Please add a name"
              helperText="Name (lowercase, no spaces)"
            />
            <br />
            <TextField
              id="descriptionNewItem"
              multiline
              rows="4"
              placeholder="Please add a description"
              helperText="Description"
            />
            <br />
            <Button id="submitButton" type="submit">
              Submit
            </Button>
            <Button
              id="closeButton"
              onClick={() => portalCloserLocal({} as SyntheticEvent)}
            >
              Close
            </Button>
          </form>
        )}
      </PortalContext.Consumer>
    </div>
  );
}

function generateYangAddStmt(
  submitEvent: FormEvent<unknown>,
  position?: PydanticPosition
): PydanticStatementInput {
  const updatedForm = submitEvent.target as HTMLFormElement;
  const typeEl = updatedForm.elements.namedItem(
    "selectType"
  ) as HTMLSelectElement;
  const nameEl = updatedForm.elements.namedItem(
    "nameOfNewItem"
  ) as HTMLSelectElement;
  const descEl = updatedForm.elements.namedItem(
    "descriptionNewItem"
  ) as HTMLSelectElement;
  if (position) {
    position.line += 10000;
  }

  const yangAddStmt = {
    keyword: typeEl.value,
    arg: nameEl.value,
    isChanged: true,
    substmts: [] as PydanticStatementInput[],
    pos: position,
  } as PydanticStatementInput;

  yangAddStmt.substmts?.push({
    keyword: "type",
    arg: "string",
    isChanged: true,
    pos: {
      ref: position?.ref,
      line: position ? position.line + 1 : 0,
    } as PydanticPosition,
  } as PydanticStatementInput);

  yangAddStmt.substmts?.push({
    keyword: "description",
    arg: descEl.value,
    isChanged: true,
    pos: {
      ref: position?.ref,
      line: position ? position.line + 2 : 0,
    } as PydanticPosition,
  } as PydanticStatementInput);

  return yangAddStmt;
}
