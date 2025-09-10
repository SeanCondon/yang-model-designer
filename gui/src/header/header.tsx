/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import "./header.css";

export default function AppHeader() {
  return (
    <div className={`brand-icon-padded`}>
      <img src={"AETHER.png"} alt="brand-logo" width="200px" />
      <span>
        &nbsp;&nbsp;&nbsp;<big>Yang Model Designer</big>
      </span>
    </div>
  );
}
