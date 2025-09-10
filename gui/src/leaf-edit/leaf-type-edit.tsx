/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  PydanticPosition,
  PydanticPyangErrors,
  PydanticStatementInput,
} from "../pyang/pyangSchemas";
import StringType from "./string-type";
import { FormEvent, SyntheticEvent, useState } from "react";
import IntegerType from "./integer-type";
import BinaryType from "./binary-type";
import Decimal64Type from "./decimal64-type";
import LeafrefType from "./leafref-type";
import EnumerationType from "./enumeration-type";
import { PortalContext } from "../model/yang-module";
import "./leaf-type-edit.css";
import {
  ReplaceYangStatementInModuleModuleModuleIdRevisionReplacePostError,
  useReplaceYangStatementInModuleModuleModuleIdRevisionReplacePost,
} from "../pyang/pyangComponents";
import { useDispatch } from "react-redux";
import { increment as changeIncrement } from "../store/changeSlice";
import { addError, reset as errorReset } from "../store/errorSlice";
import { Button, Typography } from "@mui/material";
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from "@mui/icons-material";

const enumSubFields = ["value", "description", "reference", "status"];

export default function YangLeafTypeEdit() {
  const [datatype, setDatatype] = useState<string>();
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
          yangStmt: typeStmtLocal,
          itemPath: leafPathLocal,
          metaInfo: metaInfoLocal,
          closePortal: portalCloserLocal,
          changeItemPath: pathChanger,
          changeStmt: stmtChanger,
        }) => (
          <form
            name="leafTypeUpdateForm"
            onSubmit={(event) => {
              event.preventDefault();
              const typeStmtReplace = generateTypeUpdate(
                event,
                typeStmtLocal.pos
              );
              changeObject.mutate({
                queryParams: {
                  pyang_context_id: metaInfoLocal.pyang_context_id,
                  statement_path: "^" + leafPathLocal.join("^") + "^type",
                },
                pathParams: {
                  moduleId: metaInfoLocal.moduleId,
                  revision: metaInfoLocal.revision,
                },
                body: typeStmtReplace,
              });
              // slight delay before we close the portal, so that form can submit
              setTimeout(() => {
                stmtChanger({} as PydanticStatementInput);
                pathChanger([]);
                portalCloserLocal(event);
              }, 200);
            }}
          >
            {/*Show only the last element of the path*/}
            <h3>{leafPathLocal.slice(leafPathLocal.length - 1)}</h3>
            <h5>Data Type</h5>
            <select
              id="dataTypeSelector"
              value={datatype ? datatype : typeStmtLocal.arg}
              onChange={(event) => setDatatype(event.target.value)}
            >
              <optgroup label="built-in">
                <option value="string">string</option>
                <option value="decimal64">decimal64</option>
                <option value="uint8">uint8</option>
                <option value="uint16">uint16</option>
                <option value="uint32">uint32</option>
                <option value="uint64">uint64</option>
                <option value="int8">int8</option>
                <option value="int16">int16</option>
                <option value="int32">int32</option>
                <option value="int64">int64</option>
                <option value="boolean">boolean</option>
                <option value="binary">binary</option>
                <option value="int64">empty</option>
              </optgroup>
              <optgroup label="complex">
                <option value="leafref">leafref</option>
                <option value="enumeration">enumeration</option>
              </optgroup>
              <optgroup label="yang-types">
                <option>uri</option>
                <option>mac-address</option>
              </optgroup>
            </select>
            {typeStmtLocal?.hasError ? (
              <ErrorIcon className="stmt-error" />
            ) : null}
            {typeStmtLocal?.isChanged ? (
              <CheckCircleIcon className="change-marker" />
            ) : null}
            {dataTypeSelector(typeStmtLocal, datatype)}
            <Typography>&nbsp;</Typography>
            <Button id="submitButton" type="submit">
              Submit
            </Button>
            <Button
              id="closeButton"
              onClick={() => {
                stmtChanger({} as PydanticStatementInput);
                pathChanger([]);
                portalCloserLocal({} as SyntheticEvent);
              }}
            >
              Close
            </Button>
          </form>
        )}
      </PortalContext.Consumer>
    </div>
  );
}

// the dataTypeStmt is an existing value - 'datatypeDynamic` is the newly selected type on the form
function dataTypeSelector(
  dataTypeStmt: PydanticStatementInput | undefined,
  datatypeDynamic: string | undefined
) {
  if (dataTypeStmt === undefined) {
    return <p>No 'type' field found on leaf</p>;
  }
  switch (datatypeDynamic ? datatypeDynamic : dataTypeStmt.arg) {
    case "string":
      return (
        <StringType
          keyword={dataTypeStmt.keyword}
          arg={dataTypeStmt.arg}
          pos={dataTypeStmt.pos}
          substmts={dataTypeStmt.substmts}
        />
      );
    case "binary":
      return (
        <BinaryType
          keyword={dataTypeStmt.keyword}
          arg={dataTypeStmt.arg}
          pos={dataTypeStmt.pos}
          substmts={dataTypeStmt.substmts}
        />
      );
    case "int8":
    case "int16":
    case "int32":
    case "int64":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64":
      return (
        <IntegerType
          keyword={dataTypeStmt.keyword}
          arg={dataTypeStmt.arg}
          pos={dataTypeStmt.pos}
          substmts={dataTypeStmt.substmts}
        />
      );
    case "decimal64":
      return (
        <Decimal64Type
          keyword={dataTypeStmt.keyword}
          arg={dataTypeStmt.arg}
          pos={dataTypeStmt.pos}
          substmts={dataTypeStmt.substmts}
        />
      );
    case "leafref":
      return (
        <LeafrefType
          keyword={dataTypeStmt.keyword}
          arg={dataTypeStmt.arg}
          pos={dataTypeStmt.pos}
          substmts={dataTypeStmt.substmts}
        />
      );
    case "enumeration":
      return (
        <EnumerationType
          keyword={dataTypeStmt.keyword}
          arg={dataTypeStmt.arg}
          pos={dataTypeStmt.pos}
          substmts={dataTypeStmt.substmts}
        />
      );
    default:
      return (
        <div>
          <strong>
            {datatypeDynamic ? datatypeDynamic : dataTypeStmt.arg}
          </strong>
        </div>
      );
  }
}

function generateTypeUpdate(
  submitEvent: FormEvent<unknown>,
  position?: PydanticPosition
): PydanticStatementInput {
  const updatedForm = submitEvent.target as HTMLFormElement;
  const dataTypeEl = updatedForm.elements.namedItem(
    "dataTypeSelector"
  ) as HTMLSelectElement;

  const typeReplaceStmt = {
    keyword: "type",
    arg: dataTypeEl.value,
    substmts: [] as PydanticStatementInput[],
    pos: position,
  } as PydanticStatementInput;
  console.log(
    "Submit event",
    updatedForm.name,
    updatedForm.length,
    updatedForm.reportValidity(),
    dataTypeEl.value
  );
  for (let i = 0; i < updatedForm.length; i++) {
    const formElement = updatedForm.elements.item(i);
    switch (formElement?.id) {
      case "submitButton":
      case "closeButton":
      case "dataTypeSelector":
        continue;
      default:
        // For enumeration definitions
        if (formElement?.id.includes("EnumInput-")) {
          const fieldIdx = formElement.id.lastIndexOf("EnumInput-");
          const idxStr = formElement.id.substring(fieldIdx + 10);
          const idx = parseInt(idxStr);
          const fieldName = formElement.id.substring(0, fieldIdx);
          const value = (formElement as HTMLInputElement).value;
          if (fieldName === "enum") {
            const enumStmt = {
              keyword: "enum",
              arg: value,
              pos: {
                ref: typeReplaceStmt.pos.ref,
                line: typeReplaceStmt.pos.line + 10000 + idx * 10,
              } as PydanticPosition,
              substmts: [],
            } as PydanticStatementInput;
            typeReplaceStmt.substmts?.push(enumStmt);
          } else if (
            (fieldName === "value" ||
              fieldName === "description" ||
              fieldName === "reference" ||
              fieldName === "status") &&
            value.length > 0
          ) {
            const subStmt = {
              keyword: fieldName,
              arg: value,
              pos: {
                ref: typeReplaceStmt.pos.ref,
                line:
                  typeReplaceStmt.pos.line +
                  10000 +
                  idx * 10 +
                  1 +
                  enumSubFields.indexOf(fieldName),
              } as PydanticPosition,
              substmts: [],
            } as PydanticStatementInput;
            typeReplaceStmt.substmts?.at(idx)?.substmts?.push(subStmt);
          }
          // or for all other single level fields
        } else if (formElement?.id.includes("Input")) {
          const fieldName = formElement?.id.slice(
            0,
            formElement?.id.length - "Input".length
          );
          const value = (formElement as HTMLInputElement).value;
          if (value !== null && value !== "") {
            typeReplaceStmt.substmts?.push({
              keyword: fieldName,
              arg: (formElement as HTMLInputElement).value,
              pos: {
                ref: typeReplaceStmt.pos.ref,
                line: typeReplaceStmt.pos.line + 10000 + i,
              } as PydanticPosition,
            } as PydanticStatementInput);
          }
        }
    }
  }
  return typeReplaceStmt;
}
