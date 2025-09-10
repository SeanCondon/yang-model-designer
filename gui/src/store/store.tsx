/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { configureStore } from "@reduxjs/toolkit";
import errorReducer from "./errorSlice";
import changeReducer from "./changeSlice";

export const store = configureStore({
  reducer: {
    error: errorReducer,
    change: changeReducer,
  },
});
export type RootState = ReturnType<typeof store.getState>;
