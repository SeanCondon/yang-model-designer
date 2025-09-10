/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PortalContext } from "../model/yang-module";
import { FormEvent, SyntheticEvent, useState } from "react";
import { useDispatch } from "react-redux";
import {
  ReplaceYangStatementInModuleModuleModuleIdRevisionReplacePostError,
  useReplaceYangStatementInModuleModuleModuleIdRevisionReplacePost,
} from "../pyang/pyangComponents";
import { increment as changeIncrement } from "../store/changeSlice";
import { addError, reset as errorReset } from "../store/errorSlice";
import {
  PydanticPosition,
  PydanticPyangErrors,
  PydanticStatementInput,
} from "../pyang/pyangSchemas";
import { Button, Typography } from "@mui/material";

export default function YangLeafOptionsEdit() {
  const [description, setDescription] = useState<string>();
  const [units, setUnits] = useState<string>();
  const [config, setConfig] = useState<string>();
  const [mandatory, setMandatory] = useState<string>();
  const [defaultValue, setDefaultValue] = useState<string>();
  const [reference, setReference] = useState<string>();
  const [status, setStatus] = useState<string>();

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
    <div id="leafEditPanel">
      <PortalContext.Consumer>
        {({
          yangStmt: leafStmtLocal,
          itemPath: leafPathLocal,
          metaInfo: metaInfoLocal,
          closePortal: portalCloserLocal,
        }) => (
          <form
            name="leafOptionsUpdateForm"
            onSubmit={(event) => {
              event.preventDefault();
              updateLeafStmt(event, leafStmtLocal);
              changeObject.mutate({
                queryParams: {
                  pyang_context_id: metaInfoLocal.pyang_context_id,
                  statement_path: "^" + leafPathLocal.join("^"),
                },
                pathParams: {
                  moduleId: metaInfoLocal.moduleId,
                  revision: metaInfoLocal.revision,
                },
                body: leafStmtLocal,
              });
              // slight delay before we close the portal, so that form can submit
              setTimeout(() => portalCloserLocal(event), 200);
            }}
          >
            <h3>{leafPathLocal.slice(leafPathLocal.length - 1)}</h3>
            <p>
              Type:{" "}
              {
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "type"
                )?.arg
              }
            </p>
            <Typography>Description</Typography>
            <textarea
              id="descriptionInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "description"
                )?.arg
              }
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            ></textarea>
            <Typography>Units</Typography>
            <input
              id="unitsInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "units"
                )?.arg
              }
              value={units}
              onChange={(event) => setUnits(event.target.value)}
            />
            <Typography>Read-write (True if not specified)</Typography>
            <select
              id="configInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "config"
                )?.arg
              }
              value={config}
              onChange={(event) => setConfig(event.target.value)}
            >
              <option value="not-specified">Not Specified</option>
              <option value="true">True</option>
              <option value="false">False</option>
            </select>
            <Typography>Mandatory (False if not specified)</Typography>
            <select
              id="mandatoryInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "mandatory"
                )?.arg
              }
              value={mandatory}
              onChange={(event) => setMandatory(event.target.value)}
            >
              <option value="not-specified">Not Specified</option>
              <option value="true">True</option>
              <option value="false">False</option>
            </select>
            <Typography>Default (only if not mandatory)</Typography>
            <input
              id="defaultInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "default"
                )?.arg
              }
              value={defaultValue}
              onChange={(event) => setDefaultValue(event.target.value)}
            />

            <Typography>Reference (informational)</Typography>
            <input
              id="referenceInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "reference"
                )?.arg
              }
              value={reference}
              onChange={(event) => setReference(event.target.value)}
            />
            <Typography>Status (informational)</Typography>
            <select
              id="statusInput"
              defaultValue={
                leafStmtLocal.substmts?.find(
                  (ss: PydanticStatementInput) => ss.keyword === "status"
                )?.arg
              }
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="not-specified">Not specified</option>
              <option value="current">Current</option>
              <option value="deprecated">Deprecated</option>
              <option value="obsolete">Obsolete</option>
            </select>
            <Typography>&nbsp;</Typography>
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

function updateLeafStmt(
  submitEvent: FormEvent<unknown>,
  originalLeafStmt: PydanticStatementInput
): void {
  const updatedForm = submitEvent.target as HTMLFormElement;

  for (let i = 0; i < updatedForm.elements.length; i++) {
    const formField = updatedForm.elements.item(i) as HTMLInputElement;
    const fieldName = formField.id.substring(0, formField.id.length - 5);
    let output: any;
    let remove = false;
    if (formField.value === "") {
      remove = true;
    } else {
      switch (fieldName) {
        case "description":
        case "reference":
        case "units":
        case "default":
          output = formField.value;
          break;
        case "config":
        case "mandatory":
        case "status":
          if (formField.value === "not-specified") {
            remove = true;
          } else {
            output = formField.value;
          }
          break;
        default:
          return;
      }
    }
    console.log("value for ", fieldName, "=", output, "Remove:", remove);
    if (originalLeafStmt.substmts) {
      originalLeafStmt.isChanged = true;
      const ss = originalLeafStmt.substmts.find(
        (ss) => ss.keyword === fieldName
      );
      if (ss) {
        const idx = originalLeafStmt.substmts?.indexOf(ss);
        if (remove) {
          originalLeafStmt.substmts.splice(idx, 1);
        } else if (idx > -1) {
          originalLeafStmt.substmts[idx].arg = output;
        }
      } else if (!remove) {
        originalLeafStmt.substmts.push({
          keyword: fieldName,
          arg: output,
          isChanged: true,
          substmts: [],
          pos: {
            ref: originalLeafStmt.pos.ref,
            line: originalLeafStmt.pos.line + 10000 + i,
          } as PydanticPosition,
        } as PydanticStatementInput);
      }
    }
  }
}
