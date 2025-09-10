/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { createSlice } from "@reduxjs/toolkit";
import { RootState } from "./store";

export interface ChangeState {
  count: number;
}

export const changeSlice = createSlice({
  name: "change",
  initialState: { count: 0 } as ChangeState,
  reducers: {
    reset: (state) => {
      state.count = 0;
    },
    increment: (state) => {
      state.count += 1;
    },
  },
});

export const { reset, increment } = changeSlice.actions;

export const selectCount = (state: RootState) => state.change.count;

export default changeSlice.reducer;
