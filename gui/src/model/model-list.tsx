/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

// const modelsFolder = "models"
import React, { createContext, useEffect, useState } from "react";
import { Box, Card } from "@mui/material";
import {
  createBrowserRouter,
  Link,
  Outlet,
  RouterProvider,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { LoadModel } from "./model-load";
import { fetchGetModelListModelListGet } from "../pyang/pyangComponents";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AppHeader from "../header/header";
import { ApiContext, Metadata, ModelFolderNames } from "../pyang/pyangSchemas";
import LoadYangModule from "./yang-module";
import DisplayMetaData from "./metadata";
import { Provider } from "react-redux";
import { store } from "../store/store";

const queryClient = new QueryClient();

export const emptyMetadata: Metadata = {
  // for that moment before the fetch response
  name: "unknown",
  version: "unknown",
  goPackage: "unknown",
  artifactName: "unknown",
  modules: [],
  contactName: "unknown",
  contactUrl: "unknown",
  licenseName: "unknown",
};

export const PyangContext = createContext<ApiContext>({
  metadata: emptyMetadata,
  pyang_context_id: 0,
});

export default function QueryPyang() {
  const [modelList, setModelList] = useState<string[]>();

  const routerBase = process.env.REACT_APP_VMD_ROUTER_BASENAME;

  useEffect(() => {
    fetchGetModelListModelListGet({})
      .then((response) => setModelList(response.folders))
      .catch((err) => {
        console.warn("not found", err);
      });
  }, []);

  const router = createBrowserRouter(
    [
      {
        element: <ModelList folders={modelList} />,
        index: true,
        loader: async ({ params }) =>
          console.log("router / called with params", params),
      },
      {
        element: <LoadModel />,
        path: ":modelId",
        loader: async ({ params }) =>
          console.log("router /:modelId called with params", params),
        children: [
          {
            element: <DisplayMetaData />,
            index: true,
            loader: async ({ params }) =>
              console.log("router /:modelId/ called with params", params),
          },
          {
            element: <LoadYangModule />,
            path: ":yangId/:yangRevision",
            loader: async ({ params }) =>
              console.log(
                "router /:modelId/:yangId/:yangRevision called with params",
                params
              ),
          },
        ],
      },
    ],
    {
      basename: routerBase,
    }
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <AppHeader />
        <RouterProvider router={router} />
      </Provider>
    </QueryClientProvider>
  );
}

export function ModelList(modelFolderNames: ModelFolderNames) {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  // Needed for Docker/Kubernetes to launch in the context of a specific model
  // e.g. http://localhost:31190/?modelId=testdevice-1.0.x
  useEffect(() => {
    if (params && params.has("modelId")) {
      const model = params.get("modelId");
      if (model !== null) {
        navigate("/" + model.toString());
      }
    }
  });

  return (
    <Box sx={{ p: 3 }}>
      <span>List of models</span>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3, mt: 2 }}>
        {modelFolderNames.folders?.map((m, idx) => (
          <Card
            key={idx}
            variant="outlined"
            sx={{ width: 240, "&:hover": { boxShadow: 3, cursor: "pointer" } }}
          >
            <Link to={m} style={{ textDecoration: "none", color: "inherit" }}>
              <img
                alt="Aether logo PNG"
                src={"/AETHER.png"}
                width="100%"
                style={{ display: "block" }}
              />
              <Box sx={{ p: 2, pt: 1 }}>
                <h3>Model:&nbsp;{m}</h3>
              </Box>
            </Link>
          </Card>
        ))}
      </Box>
      <Outlet />
    </Box>
  );
}
