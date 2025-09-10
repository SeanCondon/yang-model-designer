# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0

from __future__ import annotations

from pyang import statements
from pydantic import BaseModel
from typing import List


def recurse_sub_statements(sub: statements.Statement, errors: List,
                           changes: List[PydanticPosition], ignore_error_tags: List[str]):
    """recursive method that walks through a sub statement
    and adds them to a pydantic version of them"""
    psub = PydanticStatement.model_construct()
    if str(type(sub)) == "pyang.statements.ContainerStatement":
        psub = PydanticContainerStatement.model_construct()
        psub.container = True
    psub.arg = sub.__getattribute__("arg")
    psub.keyword = sub.__getattribute__("keyword")
    pos = sub.__getattribute__("pos")
    psub.pos = PydanticPosition.model_construct(ref=pos.__getattribute__("ref"), line=pos.__getattribute__("line"))
    for (epos, ename, etxt) in errors:
        if epos.ref == psub.pos.ref and epos.line == psub.pos.line and ename not in ignore_error_tags:
            psub.hasError = ename
            psub.errorDetail = " ".join(etxt)
    for change in changes:
        if change.ref == psub.pos.ref and change.line == psub.pos.line:
            psub.isChanged = True
    subs = sub.__getattribute__("substmts")
    for ssub in subs:
        psub.substmts.append(recurse_sub_statements(ssub, errors, changes, ignore_error_tags))
    return psub


class PydanticPosition(BaseModel):
    """utility class for keeping the line and file that a statement belongs to"""
    ref: str
    line: int


class PydanticStatement(BaseModel):
    """Represents a Pydantic mirror of the pyang Statement class. Statement is
    the base for 19 different subclasses"""
    keyword: str
    arg: str
    substmts: List[PydanticStatement] = []
    pos: PydanticPosition
    isChanged: bool = False
    hasError: str = ""
    errorDetail: str = ""

class PydanticContainerStatement(PydanticStatement):
    """Represents a Pydantic mirror of the pyang ContainerStatement"""
    container: bool = True


class PydanticModSubmodStatement(PydanticStatement):
    """Represents a Pydantic mirror of the pyang ModSubmodStatement"""

    def from_mod_submod_statement(self, module: statements.ModSubmodStatement,
                                  errors: List,
                                  changes: List[str], ignore_error_tags: List[str]):
        """model_construct a PydanticModSubmodStatement from a ModSubmodStatement.
        This recursively walks the tree of sub statements to build the mirror"""
        self.arg = module.arg
        self.keyword = module.keyword
        pos = module.__getattribute__("pos")
        self.pos = PydanticPosition.model_construct(ref=pos.__getattribute__("ref"), line=pos.__getattribute__("line"))
        for (epos, ename, etxt) in errors:
            if epos.ref == self.pos.ref and epos.line == self.pos.line:
                self.hasError = ename
                self.errorDetail = " ".join(etxt)
        for pos in changes:
            if pos.ref == self.pos.ref and pos.line == self.pos.line:
                self.isChanged = True
        subs = module.__getattribute__("substmts")
        for sub in subs:
            psub = recurse_sub_statements(sub, errors, changes, ignore_error_tags)
            self.substmts.append(psub)


class PydanticModules(BaseModel):
    """Represents a Pydantic collection of modules"""
    modules: List[PydanticModSubmodStatement] = []


class PydanticPyangError(BaseModel):
    """Reperesents a parsing error"""
    position: PydanticPosition
    value: str
    msg: List[str] = []

    def from_pyang_error(self, errPosition, errTags, errArgs):
        self.position = PydanticPosition.model_construct(ref=errPosition.__getattribute__("ref"),
                                                   line=errPosition.__getattribute__("line"))
        self.value = errTags
        if len(errArgs) > 0:
            self.msg.append(errArgs[0])
        if len(errArgs) > 1:
            self.msg.append(errArgs[1])


class PydanticPyangErrors(BaseModel):
    """multiple parsing errors"""
    errors: List[PydanticPyangError] = []
