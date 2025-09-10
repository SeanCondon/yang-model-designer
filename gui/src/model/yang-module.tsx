/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  createContext,
  SyntheticEvent,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  PydanticModSubmodStatement,
  PydanticStatementInput,
} from "../pyang/pyangSchemas";
import { fetchGetModelModuleModuleIdRevisionGet } from "../pyang/pyangComponents";
import { extractType } from "./yang-extract-type";
import { PyangContext } from "./model-list";
import { useParams } from "react-router-dom";
import YangLeafTypeEdit from "../leaf-edit/leaf-type-edit";
import usePortal from "react-useportal";
import { useSelector } from "react-redux";
import { selectCount as selectChangeCount } from "../store/changeSlice";
import YangLeafOptionsEdit from "../leaf-edit/leaf-options-edit";
import YangStmtAdd from "../yang-stmt-add/yang-stmt-add";

export interface MetaInfo {
  moduleId: string;
  revision: string;
  pyang_context_id: number;
}

export interface PortalContextIf {
  yangStmt: PydanticStatementInput;
  itemPath: string[];
  metaInfo: MetaInfo;
  changeStmt: (stmt: PydanticStatementInput) => void;
  changeItemPath: (path: string[]) => void;
  changeMetaInfo: (metaInfo: MetaInfo) => void;
  openPortal: (event: SyntheticEvent) => void;
  closePortal: (event: SyntheticEvent) => void;
}

export const PortalContext = createContext<PortalContextIf>({
  yangStmt: {
    arg: "initial-arg",
    keyword: "initial-keyword",
  } as PydanticStatementInput,
  itemPath: [],
  metaInfo: {} as MetaInfo,
  changeStmt: () => {},
  changeItemPath: () => {},
  changeMetaInfo: () => {},
  openPortal: () => {},
  closePortal: () => {},
} as PortalContextIf);

export default function LoadYangModule() {
  let params = useParams();

  const [yangStatements, setYangStatements] =
    useState<PydanticModSubmodStatement>();

  const [contextStmt, setContextStmt] = useState<PydanticStatementInput>({
    arg: "unclicked",
    keyword: "unclicked",
  } as PydanticStatementInput);

  const [itemPath, setItemPath] = useState<string[]>();

  const ctx = useContext(PyangContext);

  const changeCountSelector = useSelector(selectChangeCount);

  // Portal is the pop-up window - the div is defined in index.html
  // When a user clicks on a Leaf data type Tag it assigns the type Statement to the EditLefContext
  // and calls openPortal function to display the details. This windows also acts as a form allowing
  // the type to be updated
  const portalEl = document.getElementById("portal");
  const { openPortal, closePortal, isOpen, Portal } = usePortal({
    closeOnOutsideClick: true,
    closeOnEsc: true,
    bindTo: portalEl != null ? portalEl : undefined,
  });

  useEffect(() => {
    fetchGetModelModuleModuleIdRevisionGet({
      pathParams: {
        moduleId: params.yangId ? params.yangId : "unknown",
        revision: params.yangRevision ? params.yangRevision : "unknown",
      },
      queryParams: {
        pyang_context_id: ctx.pyang_context_id,
      },
    })
      .then((response) => setYangStatements(response))
      .catch((err) =>
        console.warn(
          `Error getting YANG module ${params.yangId} ${params.yangRevision}. 
          Context ${ctx.pyang_context_id}`,
          err
        )
      )
      .finally(() =>
        console.log(
          `Finished getting ${params.yangId} ${params.yangRevision}. Context ${ctx.pyang_context_id}`
        )
      );
  }, [ctx, params, changeCountSelector]);

  return (
    <div>
      <h3>
        Yang file: {params.yangId}@{params.yangRevision}.yang
      </h3>
      <PortalContext.Provider
        value={
          {
            yangStmt: contextStmt,
            itemPath: itemPath,
            metaInfo: {
              moduleId: params.yangId ? params.yangId : "unknown",
              revision: params.yangRevision ? params.yangRevision : "unknown",
              pyang_context_id: ctx.pyang_context_id,
            } as MetaInfo,
            changeStmt: setContextStmt,
            changeItemPath: setItemPath,
            openPortal: openPortal,
            closePortal: closePortal,
          } as PortalContextIf
        }
      >
        {isOpen && (
          <Portal>
            {contextStmt.keyword === "type" ? (
              <YangLeafTypeEdit />
            ) : contextStmt.keyword === "leaf" ? (
              <YangLeafOptionsEdit />
            ) : (
              <YangStmtAdd />
            )}
          </Portal>
        )}
        {extractType(
          yangStatements ? yangStatements : ({} as PydanticModSubmodStatement),
          0,
          false,
          "???",
          [],
          setContextStmt,
          setItemPath,
          openPortal
        )}
      </PortalContext.Provider>
    </div>
  );
}
