/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  fetchPostModelLoadModelLoadPost,
  fetchPostModelUnloadModelUnloadPost,
  usePostYangModuleModuleIdRevisionYangPost,
} from "../pyang/pyangComponents";
import { Link, Outlet, useParams } from "react-router-dom";
import { emptyMetadata, PyangContext } from "./model-list";
import { Button } from "@mui/material";
import { ApiContext } from "../pyang/pyangSchemas";
import { useDispatch, useSelector } from "react-redux";
import {
  selectCount as selectChangeCount,
  reset as changeReset,
} from "../store/changeSlice";
import {
  selectCount as selectErrorCount,
  selectErrors,
} from "../store/errorSlice";
import { reset as errorReset } from "../store/errorSlice";
import "./model-load.css";
import { Error as ErrorIcon } from "@mui/icons-material";

export function LoadModel() {
  let params = useParams();
  const [localPyangContext, setLocalPyangContext] = useState<ApiContext>({
    metadata: emptyMetadata,
    pyang_context_id: 0,
  });
  const dispatch = useDispatch();

  const changeCountSelector = useSelector(selectChangeCount);
  const errorCountSelector = useSelector(selectErrorCount);
  const errorArraySelector = useSelector(selectErrors);

  // Get a model in the /models folder
  useEffect(() => {
    fetchPostModelLoadModelLoadPost({
      queryParams: {
        path: params.modelId ? params.modelId : "",
      },
    }).then((response) => {
      console.log("Loaded context", response.pyang_context_id);
      setLocalPyangContext({
        pyang_context_id: response.pyang_context_id,
        metadata: response.metadata,
      } as ApiContext);
    });
  }, [params.modelId]);

  const saveYangToDisk = usePostYangModuleModuleIdRevisionYangPost({
    onSuccess: (data) => {
      dispatch(changeReset());
      dispatch(errorReset());
      console.log("updating YANG completed", data);
    },
    onError: (error) => {
      console.warn("error saving YANG", error);
    },
  });

  return (
    <div>
      <PyangContext.Provider value={localPyangContext}>
        <div>
          <Link to=".">
            <Button id="metadataButton">Metadata</Button>
          </Link>
          {localPyangContext?.metadata.modules?.map((mod, idx) => (
            <Link to={mod.name + "/" + mod.revision} key={idx}>
              <Button>{mod.name}</Button>
            </Link>
          ))}
          <Link to="/">
            <Button
              id="closeButton"
              onClick={() => {
                fetchPostModelUnloadModelUnloadPost({
                  queryParams: {
                    pyang_context_id: localPyangContext
                      ? localPyangContext?.pyang_context_id
                      : 0,
                  },
                })
                  .then((response) =>
                    console.log(
                      "Unloaded context",
                      localPyangContext?.pyang_context_id,
                      response
                    )
                  )
                  .finally(() => {
                    localPyangContext.pyang_context_id = 0;
                    localPyangContext.metadata = emptyMetadata;
                    dispatch(changeReset());
                    dispatch(errorReset());
                  });
              }}
            >
              {changeCountSelector === 0 || errorCountSelector > 0
                ? "Close"
                : "Discard"}
            </Button>
          </Link>
          <Button
            id="saveButton"
            onClick={() => {
              localPyangContext.metadata.modules?.forEach((md, idx) => {
                saveYangToDisk.mutate({
                  pathParams: {
                    moduleId: md.name,
                    revision: md.revision,
                  },
                  queryParams: {
                    pyang_context_id: localPyangContext.pyang_context_id,
                  },
                });
              });
            }}
            disabled={changeCountSelector === 0 || errorCountSelector > 0}
          >
            Save
          </Button>
          &nbsp; Changes: {changeCountSelector}&nbsp;Errors:{errorCountSelector}
          &nbsp;
          {errorCountSelector > 0 && (
            <ErrorIcon
              id="errorsIcon"
              className="alert"
              onClick={() => alert(JSON.stringify(errorArraySelector))}
            />
          )}
        </div>
        <Outlet context={PyangContext} />
      </PyangContext.Provider>
    </div>
  );
}
