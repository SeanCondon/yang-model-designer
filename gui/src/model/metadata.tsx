/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { Metadata } from "../pyang/pyangSchemas";
import React from "react";
import { PyangContext } from "./model-list";
import {
  Paper,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  useTheme, // Import useTheme to access the palette
} from "@mui/material";

interface kvPair {
  key: string;
  value: string;
}

export default function DisplayMetaData() {
  const theme = useTheme(); // Hook to get the current theme

  return (
    <div>
      <h3>Metadata</h3>
      <PyangContext.Consumer>
        {({ metadata: metadataX }) => (
          <div>
            {/* This is the MUI table with zebra striping */}
            <TableContainer
              component={Paper}
              sx={{
                width: "fit-content", // This is the key change
                mb: 4,
              }}
            >
              <Table
                size="small" // This makes the rows more compact
                aria-label="metadata table"
                sx={{
                  "& .MuiTableCell-head": {
                    backgroundColor: theme.palette.grey[300],
                    fontWeight: "bold",
                  },
                  // Apply styles to the table rows
                  "& .MuiTableRow-root:nth-of-type(odd)": {
                    backgroundColor: theme.palette.action.hover,
                  },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Key</TableCell>
                    <TableCell>Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {apiContextKeyValues(metadataX).map((row) => (
                    <TableRow key={row.key}>
                      <TableCell component="th" scope="row">
                        {row.key}
                      </TableCell>
                      <TableCell>{row.value}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <h3>Modules</h3>
            {/* Modules Table - now using Material-UI */}
            <TableContainer
              component={Paper}
              sx={{
                width: "fit-content",
                mb: 4,
              }}
            >
              <Table
                size="small"
                aria-label="modules table"
                sx={{
                  "& .MuiTableCell-head": {
                    backgroundColor: theme.palette.grey[300],
                    fontWeight: "bold",
                  },
                  "& .MuiTableRow-root:nth-of-type(odd)": {
                    backgroundColor: theme.palette.action.hover,
                  },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Organization</TableCell>
                    <TableCell>Revision</TableCell>
                    <TableCell>File</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {metadataX?.modules?.map((module) => (
                    <TableRow key={module.name}>
                      <TableCell component="th" scope="row">
                        {module.name}
                      </TableCell>
                      <TableCell>{module.organization}</TableCell>
                      <TableCell>{module.revision}</TableCell>
                      <TableCell>{module.file}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        )}
      </PyangContext.Consumer>{" "}
    </div>
  );
}

/**
 * A more concise, functional approach to transform the metadata object.
 */
function apiContextKeyValues(metadata: Metadata): kvPair[] {
  if (!metadata) return [];

  return Object.entries(metadata)
    .filter(([key]) => key !== "modules")
    .map(([key, value]) => ({
      key: String(key),
      value: String(value),
    }));
}
