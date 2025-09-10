/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

'use strict';

// Do this as the first thing so that any code reading it knows the right env.
process.env.BABEL_ENV = `development`;
process.env.NODE_ENV = `development`;

module.exports = {
  plugins: ["prettier"],
  extends: [`react-app`, `react-app/jest`],
  rules: {
    "@typescript-eslint/no-unused-vars": [`warn`],
    eqeqeq: [`error`],
  },
};