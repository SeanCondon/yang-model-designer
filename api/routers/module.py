# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0
import codecs
import io
import os
import sys
import tempfile

from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import JSONResponse

from pyang import statements, plugin, error
from pyang.statements import AugmentStatement, BaseStatement, BitStatement, ChoiceStatement, ContainerStatement, \
    CommentStatement, DeviationStatement, EnumStatement, GroupingStatement, ImportStatement, LeafLeaflistStatement, \
    ListStatement, ModSubmodStatement, MustStatement, Statement, TypeStatement, TypedefStatement, UniqueStatement, \
    UsesStatement, WhenStatement

from .model import context_dict
from .utils.pydantic_pyang import PydanticStatement, PydanticPyangErrors, PydanticPyangError, PydanticModSubmodStatement

router = APIRouter(
    prefix="/module",
    tags=["module"],
)


@router.get("/{module_id}/{revision}", response_model=PydanticModSubmodStatement)
async def get_model(module_id: str, revision: str, pyang_context_id: int):
    """
    Get a single module for a loaded model.
    """
    try:
        model_ctx = context_dict[pyang_context_id]
    except KeyError:
        raise HTTPException(status_code=404, detail="context not found %s" % (pyang_context_id))

    try:
        module = model_ctx.ctx.get_module(module_id, revision)
    except BaseException as ex:
        raise HTTPException(status_code=404, detail="module or revision not found %s@%s for context %d. %s" % (
            module_id, revision, pyang_context_id, ex))
    if module is None:
        raise HTTPException(status_code=404, detail="module or revision not found %s@%s for context %d" % (
            module_id, revision, pyang_context_id))

    module_pydantic = PydanticModSubmodStatement.model_construct()
    module_pydantic.from_mod_submod_statement(module, model_ctx.ctx.errors, model_ctx.changes, model_ctx.ctx.opts.ignore_error_tags)
    return module_pydantic


@router.get("/{module_id}/{revision}/yang")
async def get_yang(
        pyang_context_id: int,
        module_id: str,
        revision: str,
):
    """
    Get the output module back with any modifications in YANG format
    """
    try:
        model_ctx = context_dict[pyang_context_id]
    except KeyError:
        raise HTTPException(status_code=404, detail='pyang_context_id %s not found' % pyang_context_id)

    fmts = {}
    xforms = {}
    for p in plugin.plugins:
        p.add_output_format(fmts)
        p.add_transform(xforms)

    emit_obj = fmts["yang"]
    if emit_obj.handle_comments:
        model_ctx.ctx.keep_comments = True
    emit_obj.setup_fmt(model_ctx.ctx)

    module = model_ctx.ctx.get_module(module_id, revision)
    if module is None:
        raise HTTPException(status_code=404, detail='module not found %s %s' % (module_id, revision))
    modules = [module]

    temp = tempfile.TemporaryFile(mode="w+", encoding="utf-8")
    try:
        emit_obj.emit(model_ctx.ctx, modules, temp)
    except error.EmitError as e:
        temp.close()
        raise HTTPException(status_code=500, detail='error emitting yang %s' % e)
    except BaseException as e:
        temp.close()
        raise HTTPException(status_code=500, detail='other error emitting yang %s' % e)
    temp.seek(0)
    return_str = temp.read()
    temp.close()

    return Response(content=return_str, media_type="application/yang")


@router.post("/{module_id}/{revision}/yang")
async def post_yang(
        pyang_context_id: int,
        module_id: str,
        revision: str,
):
    """
    Overwrite the existing YANG file with any modifications
    """
    try:
        model_ctx = context_dict[pyang_context_id]
    except KeyError:
        raise HTTPException(status_code=404, detail='pyang_context_id %s not found' % pyang_context_id)

    fmts = {}
    xforms = {}
    for p in plugin.plugins:
        p.add_output_format(fmts)
        p.add_transform(xforms)

    emit_obj = fmts["yang"]
    if emit_obj.handle_comments:
        model_ctx.ctx.keep_comments = True
    emit_obj.setup_fmt(model_ctx.ctx)

    module = model_ctx.ctx.get_module(module_id, revision)
    if module is None:
        raise HTTPException(status_code=404, detail='module not found %s %s' % (module_id, revision))
    modules = [module]

    (revision, (yang, orig_file)) = model_ctx.ctx._get_latest_rev(model_ctx.ctx.revs[module_id])

    tmpfile = orig_file + ".tmp"
    if sys.version < '3':
        fd = codecs.open(tmpfile, "w+", encoding="utf-8")
    else:
        fd = io.open(tmpfile, "w+", encoding="utf-8")
    try:
        emit_obj.emit(model_ctx.ctx, modules, fd)
        model_ctx.changes = []
    except error.EmitError as e:
        fd.close()
        os.remove(tmpfile)
        raise HTTPException(status_code=500, detail='error emitting yang %s' % e)
    except BaseException as e:
        fd.close()
        os.remove(tmpfile)
        raise HTTPException(status_code=500, detail='other emitting yang %s' % e)
    fd.close()

    try:
        os.replace(tmpfile, orig_file)
    except BaseException as ex:
        raise HTTPException(status_code=500, detail='error overwriting file %s with %s. %s' % (tmpfile, orig_file, ex))

    return "overwrote %s" % orig_file


@router.post("/{module_id}/{revision}/replace", response_model=PydanticPyangErrors, responses={
    400: {
        "model": PydanticPyangErrors
    }

})
async def replace_yang_statement_in_module(
        pyang_context_id: int,
        module_id: str,
        revision: str,
        statement_path: str,
        statement: PydanticStatement
):
    """
    Replace an existing statement and its children anywhere in the tree.
    """
    try:
        model_ctx = context_dict[pyang_context_id]
    except KeyError:
        raise HTTPException(status_code=404, detail='pyang_context_id %s not found' % pyang_context_id)

    try:
        module = model_ctx.ctx.get_module(module_id, revision)
    except BaseException as ex:
        raise HTTPException(status_code=404,
                            detail="module or revision not found %s@%s for context %d. %s\n" % (module_id, revision,
                                                                                                pyang_context_id, ex))
    if module is None:
        raise HTTPException(status_code=404,
                            detail="module or revision not found %s@%s for context %d\n" % (module_id, revision,
                                                                                            pyang_context_id))
    statement_path_parts = statement_path.split("^")
    if len(statement_path_parts) <= 1:
        raise HTTPException(status_code=404,
                            detail="no '^' in statement path %s. %s@%s for context %d\n" % (statement_path, module_id,
                                                                                            revision, pyang_context_id))

    model_ctx.ctx.errors = []
    model_ctx.changes.append(statement.pos)
    module_temp, result_str = recurse_statements(statement_path_parts[1:], module, statement)
    module_temp.i_is_validated = False
    statements.validate_module(ctx=model_ctx.ctx, module=module_temp)
    pydanticErrors = PydanticPyangErrors()
    ignoredErrors = 0
    for epos, etag, eargs in model_ctx.ctx.errors:
        if etag in model_ctx.ctx.opts.ignore_error_tags:
            ignoredErrors = ignoredErrors + 1
            continue
        perr = PydanticPyangError.construct()
        perr.from_pyang_error(epos, etag, eargs)
        pydanticErrors.errors.append(perr)
    if len(model_ctx.ctx.errors) > ignoredErrors:
        return JSONResponse(status_code=400, content=pydanticErrors.json())

    return {}


def recurse_statements(parts: [], stmt: Statement, update: PydanticStatement):
    current_part = parts[0]
    current_part_split = current_part.split(":")
    for substmt in stmt.substmts:
        if substmt.keyword == current_part_split[0]:
            child: any = ""
            if len(parts) > 1:
                if len(current_part_split) == 2 and substmt.arg != current_part_split[1]:
                    continue
                else:
                    child = recurse_statements(parts[1:], substmt, update)
            else:
                if len(current_part_split) == 2 and substmt.arg != current_part_split[1]:
                    continue
                else:
                    stmt = update_statement(substmt, update)

            return stmt, "/%s%s" % (current_part, child)
    # Not found in sub statements
    new_statement(stmt, update)


def update_statement(stmt: Statement, update: PydanticStatement):
    stmt.substmts = []  # remove existing children
    stmt.arg = update.arg
    for update_sub_stmt in update.substmts:
        new_statement(stmt, update_sub_stmt)

    return stmt


def new_statement(stmt: Statement, update: PydanticStatement):
    if update.keyword == "module" or update.keyword == "submodule":
        new_substmt = ModSubmodStatement(top=stmt.top, parent=stmt,
                                         pos=error.Position(ref=update.pos.ref),
                                         keyword=update.keyword, arg=update.arg)
    elif update.keyword == "augment":
        new_substmt = AugmentStatement(top=stmt.top, parent=stmt,
                                       pos=error.Position(ref=update.pos.ref),
                                       keyword=update.keyword, arg=update.arg)
    elif update.keyword == "base":
        new_substmt = BaseStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "bit":
        new_substmt = BitStatement(top=stmt.top, parent=stmt,
                                   pos=error.Position(ref=update.pos.ref),
                                   keyword=update.keyword, arg=update.arg)
    elif update.keyword == "choice":
        new_substmt = ChoiceStatement(top=stmt.top, parent=stmt,
                                      pos=error.Position(ref=update.pos.ref),
                                      keyword=update.keyword, arg=update.arg)
    elif update.keyword == "container":
        new_substmt = ContainerStatement(top=stmt.top, parent=stmt,
                                         pos=error.Position(ref=update.pos.ref),
                                         keyword=update.keyword, arg=update.arg)
    elif update.keyword == "deviation":
        new_substmt = DeviationStatement(top=stmt.top, parent=stmt,
                                         pos=error.Position(ref=update.pos.ref),
                                         keyword=update.keyword, arg=update.arg)
    elif update.keyword == "enum":
        new_substmt = EnumStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "grouping":
        new_substmt = GroupingStatement(top=stmt.top, parent=stmt,
                                        pos=error.Position(ref=update.pos.ref),
                                        keyword=update.keyword, arg=update.arg)
    elif update.keyword == "import":
        new_substmt = ImportStatement(top=stmt.top, parent=stmt,
                                      pos=error.Position(ref=update.pos.ref),
                                      keyword=update.keyword, arg=update.arg)
    elif update.keyword == "leaf" or update.keyword == "leaf-list":
        new_substmt = LeafLeaflistStatement(top=stmt.top, parent=stmt,
                                            pos=error.Position(ref=update.pos.ref),
                                            keyword=update.keyword, arg=update.arg)
    elif update.keyword == "list":
        new_substmt = ListStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "type":
        new_substmt = TypeStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "typedef":
        new_substmt = TypedefStatement(top=stmt.top, parent=stmt,
                                       pos=error.Position(ref=update.pos.ref),
                                       keyword=update.keyword, arg=update.arg)
    elif update.keyword == "unique":
        new_substmt = UniqueStatement(top=stmt.top, parent=stmt,
                                      pos=error.Position(ref=update.pos.ref),
                                      keyword=update.keyword, arg=update.arg)
    elif update.keyword == "uses":
        new_substmt = UsesStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "must":
        new_substmt = MustStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "when":
        new_substmt = WhenStatement(top=stmt.top, parent=stmt,
                                    pos=error.Position(ref=update.pos.ref),
                                    keyword=update.keyword, arg=update.arg)
    elif update.keyword == "_comment":
        new_substmt = CommentStatement(top=stmt.top, parent=stmt,
                                       pos=error.Position(ref=update.pos.ref),
                                       keyword=update.keyword, arg=update.arg)
    else:
        new_substmt = Statement(top=stmt.top, parent=stmt,
                                pos=error.Position(ref=update.pos.ref),
                                keyword=update.keyword, arg=update.arg)
    new_substmt.pos.line = update.pos.line
    update_statement(new_substmt, update)
    stmt.substmts.append(new_substmt)
