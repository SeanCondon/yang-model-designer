/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PydanticPyangError } from "../pyang/pyangSchemas";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "./store";

export interface ErrorState {
  count: number;
  errors: PydanticPyangError[];
}

const initialState: ErrorState = {
  count: 0,
  errors: [],
};

export const errorSlice = createSlice({
  name: "error",
  initialState: initialState,
  reducers: {
    reset: (state) => {
      state.errors = [];
      state.count = 0;
    },
    addError: (state, action: PayloadAction<PydanticPyangError>) => {
      state.count += 1;
      state.errors.push(action.payload);
    },
  },
});

export const { reset, addError } = errorSlice.actions;

export const selectCount = (state: RootState) => state.error.count;
export const selectErrors = (state: RootState) => state.error.errors;

export default errorSlice.reducer;
