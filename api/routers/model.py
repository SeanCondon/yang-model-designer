# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0

import optparse
import os
import tempfile
from contextlib import asynccontextmanager
from typing import List

import yaml
from fastapi import APIRouter, HTTPException, Response
from pyang import context, repository, syntax, plugin, error
from pydantic import BaseModel
from pydantic.types import date
from .utils.pydantic_pyang import PydanticPosition

from .utils import constants

@asynccontextmanager
async def lifespan(app: APIRouter):
    startup_pyang()
    yield

router = APIRouter(
    prefix="/model",
    tags=["model"],
    lifespan=lifespan
)

optparser = optparse.OptionParser("usage", add_help_option=False)
model_mount = os.environ.setdefault("MODEL_MOUNT", "/models")




def startup_pyang():
    plugin.init([])

    fmts = {}
    xforms = {}
    for p in plugin.plugins:
        p.add_output_format(fmts)
        p.add_transform(xforms)

    optparser.version = '%prog 2.6.1'
    optparser.add_options(new_optlist(xforms, fmts))

    for p in plugin.plugins:
        p.add_opts(optparser)


class ModelContext:
    ctx: context.Context
    changes: List[PydanticPosition] = []

    def __init__(self, ctx):
        self.ctx = ctx


context_dict = {
    0: ModelContext(ctx=context.Context)
}


class Module(BaseModel):
    name: str
    organization: str
    revision: date
    file: str


class Metadata(BaseModel):
    """"from guthub.com/onosproject/config-models/pkg/compiler/metedata.go"""
    name: str
    version: str
    modules: List[Module] = []
    getStateMode: int = 0
    lintModel: bool = True
    genOpenAPI: bool = True
    openAPITargetAlias: str = ""
    goPackage: str
    artifactName: str
    contactName: str
    contactUrl: str
    contactEmail: str | None = None
    licenseName: str
    licenseUrl: str | None = None


class ApiContext(BaseModel):
    metadata: Metadata
    pyang_context_id: int


class ModelFolderNames(BaseModel):
    folders: List[str] = []


def update_model_mount(new_mount: str):
    global model_mount
    model_mount = new_mount

@router.get("/list", response_model=ModelFolderNames)
async def get_model_list(metadata_file="metadata.yaml"):
    """
    Get the list of model folders in the root folder
    We test that the folder has a 'metadata.yaml' file
    :return: a list of models
    """
    modelFolderNames = ModelFolderNames(folders=[])

    try:
        entries = os.scandir(model_mount)
        print("scanning for model folders in", model_mount)
        for entry in entries:
            if not entry.is_dir():
                continue
            modelFolders = os.scandir(model_mount + "/" + entry.name)
            for modelFolder in modelFolders:
                if modelFolder.name == metadata_file:
                    modelFolderNames.folders.append(entry.name)
            modelFolders.close()
        entries.close()
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="directory not found " + model_mount)
    except NotADirectoryError as err:
        raise HTTPException(status_code=404, detail="is not a directory: " + str(err))
    except BaseException as err:
        raise HTTPException(status_code=404, detail="error scanning" + model_mount + ". " + str(err))

    return modelFolderNames


@router.post("/load",
             response_model=ApiContext
             )
async def post_model_load(path: str):
    """
    Loads a model and returns the context_id and metadata.
    """
    full_path = model_mount + "/" + path
    o = {"verbose": True, "no_path_recurse": False}
    repos = repository.FileRepository(full_path, no_path_recurse=o['no_path_recurse'],
                                      verbose=o['verbose'])

    ctx = context.Context(repos)

    ctx.yin_module_map = {}

    (o, args) = optparser.parse_args(args=[])
    ctx.opts = o

    try:
        with open(full_path + "/" + constants.METADATA_YAML, 'r') as f:
            md = yaml.full_load(f)
    except IOError as err:
        raise HTTPException(status_code=404, detail="metadata.yaml file not found in %s %s" % (full_path, str(err)))

    if "modules" not in md or md["modules"] is None:
        raise HTTPException(status_code=409, detail="no modules listed in %s%s/%s. There must be at least 1" %
                                                    (full_path, constants.YANG_DIR, constants.METADATA_YAML))
    for mod in md["modules"]:
        if "file" not in mod or mod["file"] is None or mod["file"] == "":
            raise HTTPException(status_code=409, detail="module " + mod["name"] + " has no 'file' field in " +
                                                        full_path + constants.YANG_DIR + "/" + constants.METADATA_YAML + ".")
        filename = mod["file"]
        try:
            with open(full_path + constants.YANG_DIR + "/" + filename, "r", encoding="utf-8") as fd:
                text = fd.read()
            # if o['verbose']:
            #     util.report_file_read(filename, "(CL)")
        except IOError as ex:
            raise HTTPException(status_code=409, detail="error %s: %s" % (filename, ex))
        except UnicodeDecodeError as ex:
            s = str(ex).replace('utf-8', 'utf8')
            raise HTTPException(status_code=409, detail="%s: unicode error: %s" % (filename, s))

        m = syntax.re_filename.search(filename)
        if m is not None:
            name, rev, in_format = m.groups()
            name = os.path.basename(name)
            added = ctx.add_module(full_path + constants.YANG_DIR + "/" + filename, text, in_format, name, rev,
                           expect_failure_error=False,
                           primary_module=True)
        else:
            added = ctx.add_module(filename, text, primary_module=True)

        if added is None:
            raise HTTPException(status_code=409, detail=f'module from file {filename} not added')
        if added.arg != mod["name"]:
            raise HTTPException(status_code=409, detail=f'module name in file does not match module name in metadata: {added.org} != {mod["name"]}')

    ctx_hash = ctx.__hash__()
    context_dict[ctx_hash] = ModelContext(ctx=ctx)
    try:
        api_context = ApiContext(metadata=Metadata.model_validate(md), pyang_context_id=ctx_hash)
    except BaseException as ex:
        raise HTTPException(status_code=409, detail="error parsing metadata %s" % ex)

    return api_context


@router.post("/unload")
async def post_model_unload(pyang_context_id: int):
    """
    Unloads a model previously loaded model.
    """
    try:
        model_ctx = context_dict[pyang_context_id]
    except KeyError:
        raise HTTPException(status_code=404, detail='pyang_context_id %s not found' % pyang_context_id)
    model_ctx.ctx.internal_reset()
    context_dict.pop(pyang_context_id)
    return {"context removed %s" % pyang_context_id}


@router.get("/tree")
async def get_tree(
        pyang_context_id: int,
):
    """
    Get the output in tree format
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

    emit_obj = fmts["tree"]
    if emit_obj.handle_comments:
        model_ctx.ctx.keep_comments = True
    emit_obj.setup_fmt(model_ctx.ctx)

    temp = tempfile.TemporaryFile(mode="w+", encoding="utf-8")
    try:
        emit_obj.emit(model_ctx.ctx, model_ctx.ctx.modules, temp)
    except error.EmitError as e:
        temp.close()
        raise HTTPException(status_code=500, detail='error emitting yang %s' % e)
    except BaseException as e:
        temp.close()
        raise HTTPException(status_code=500, detail='other emitting yang %s' % e)
    temp.seek(0)
    return_str = temp.read()
    temp.close()

    return Response(content=return_str, media_type="application/yang")


@router.delete("/{model_id}")
async def delete_model(model_id: str):
    """
    Delete a model.
    """
    raise HTTPException(status_code=501, detail='Not yet implemented')


@router.post("/{model_id}")
async def write_model(model_id: str, check_only: bool = False):
    """
    Write a model to persistent storage.
    If checkOnly is True then do not write - just run YANG linting
    """
    raise HTTPException(status_code=501, detail='Not yet implemented')


@router.post("/{model_id}/{module_id}")
async def create_model_module(model_id: str, module_id: str):
    """
    Create a new Module inside a Model.
    """
    raise HTTPException(status_code=501, detail='Not yet implemented')


@router.delete("/{model_id}/{module_id}")
async def delete_model_module(model_id: str, module_id: str):
    """
    Delete a Module inside a Model.
    """
    raise HTTPException(status_code=501, detail='Not yet implemented')


@router.put("/{model_id}/{module_id}/newyang")
async def import_model_module_newyang(model_id: str, module_id: str):
    """
    Add a YANG file as a new Module to a Model.
    """
    raise HTTPException(status_code=501, detail='Not yet implemented')


@router.get("/{model_id}/{module_id}/yang")
async def get_model_module_yang(model_id: str, module_id: str):
    """
    The backend must support reforming Statements back into YANG files and
    exporting them – each module will generate 1 YANG file.
    """
    raise HTTPException(status_code=501, detail='Not yet implemented')


def new_optlist(xforms, fmts):
    return [
        # use capitalized versions of std options help and version
        optparse.make_option("--host",
                             help="bogus host argument to swallow what uvicorn needs"),
        optparse.make_option("--port",
                             help="bogus port argument to swallow what uvicorn needs"),
        optparse.make_option("-h", "--help",
                             action="help",
                             help="Show this help message and exit"),
        optparse.make_option("-v", "--version",
                             action="version",
                             help="Show version number and exit"),
        optparse.make_option("-V", "--verbose",
                             action="store_true"),
        optparse.make_option("-e", "--list-errors",
                             dest="list_errors",
                             action="store_true",
                             help="Print a listing of all error and warning " \
                                  "codes and exit."),
        optparse.make_option("--print-error-code",
                             dest="print_error_code",
                             action="store_true",
                             help="On errors, print the error code instead " \
                                  "of the error message."),
        optparse.make_option("--print-error-basename",
                             dest="print_error_basename",
                             action="store_true",
                             help="On errors, print the basename of files " \
                                  "of the error message."),
        optparse.make_option("--msg-template",
                             dest="msg_template",
                             type="string",
                             help="Template used to display error messages. " \
                                  "This is a python new-style format string used " \
                                  "to format the message information with keys " \
                                  "file, line, code, type and msg. " \
                                  "Example: --msg-template='{file} || {line} || " \
                                  "{code} || {type} || {level} || {msg}'"),
        optparse.make_option("-W",
                             dest="warnings",
                             action="append",
                             default=[],
                             metavar="WARNING",
                             help="If WARNING is 'error', treat all warnings " \
                                  "as errors, except any listed WARNING. " \
                                  "If WARNING is 'none', do not report any " \
                                  "warnings."),
        optparse.make_option("-E",
                             dest="errors",
                             action="append",
                             default=[],
                             metavar="WARNING",
                             help="Treat each WARNING as an error.  For a " \
                                  "list of warnings, use --list-errors."),
        optparse.make_option("--ignore-error",
                             dest="ignore_error_tags",
                             action="append",
                             default=["XPATH_FUNCTION", "UNUSED_IMPORT"],
                             metavar="ERROR",
                             help="Ignore ERROR.  Use with care.  For a " \
                                  "list of errors, use --list-errors."),
        optparse.make_option("--ignore-errors",
                             dest="ignore_errors",
                             action="store_true",
                             help="Ignore all errors.  Use with care."),
        optparse.make_option("--canonical",
                             dest="canonical",
                             action="store_true",
                             help="Validate the module(s) according to the " \
                                  "canonical YANG order."),
        optparse.make_option("--verify-revision-history",
                             dest="verify_revision_history",
                             action="store_true",
                             help="Ensure that all old revisions in the " \
                                  "revision history can be found in the " \
                                  "module search path."),
        optparse.make_option("--max-line-length",
                             type="int",
                             dest="max_line_len"),
        optparse.make_option("--max-identifier-length",
                             type="int",
                             dest="max_identifier_len"),
        optparse.make_option("-t", "--transform", dest="transforms",
                             default=[], action="append",
                             help="Apply transform TRANSFORM.  Supported " \
                                  "transforms are: " + ', '.join(xforms)),
        optparse.make_option("-f", "--format",
                             dest="format",
                             help="Convert to FORMAT.  Supported formats " \
                                  "are: " + ', '.join(fmts)),
        optparse.make_option("-o", "--output",
                             dest="outfile",
                             help="Write the output to OUTFILE instead " \
                                  "of stdout."),
        optparse.make_option("-F", "--features",
                             metavar="FEATURES",
                             dest="features",
                             default=[],
                             action="append",
                             help="Features to support, default all. " \
                                  "<modname>:[<feature>,]*"),
        optparse.make_option("-X", "--exclude-features",
                             metavar="EXCLUDE_FEATURES",
                             dest="exclude_features",
                             default=[],
                             action="append",
                             help="Features not to support, default none. " \
                                  "<modname>:[<feature>,]*"),
        optparse.make_option("", "--max-status",
                             metavar="MAXSTATUS",
                             dest="max_status",
                             help="Max status to support, one of: " \
                                  "current, deprecated, obsolete"),
        optparse.make_option("", "--deviation-module",
                             metavar="DEVIATION",
                             dest="deviations",
                             default=[],
                             action="append",
                             help="Deviation module"),
        optparse.make_option("-p", "--path",
                             dest="path",
                             default=[],
                             action="append",
                             help=os.pathsep + "-separated search path for yin"
                                               " and yang modules"),
        optparse.make_option("--plugindir",
                             dest="plugindir",
                             help="Load pyang plugins from PLUGINDIR"),
        optparse.make_option("--strict",
                             dest="strict",
                             action="store_true",
                             help="Force strict YANG compliance."),
        optparse.make_option("--lax-quote-checks",
                             dest="lax_quote_checks",
                             action="store_true",
                             help="Lax check of backslash in quoted strings."),
        optparse.make_option("--lax-xpath-checks",
                             dest="lax_xpath_checks",
                             action="store_true",
                             help="Lax check of XPath expressions."),
        optparse.make_option("--trim-yin",
                             dest="trim_yin",
                             action="store_true",
                             help="In YIN input modules, trim whitespace "
                                  "in textual arguments."),
        optparse.make_option("-L", "--hello",
                             dest="hello",
                             action="store_true",
                             help="Filename of a server's hello message is "
                                  "given instead of module filename(s)."),
        optparse.make_option("--implicit-hello-deviations",
                             dest="implicit_hello_deviations",
                             action="store_true",
                             help="Attempt to parse all deviations from hello "
                                  "message regardless of declaration."),
        optparse.make_option("--keep-comments",
                             dest="keep_comments",
                             action="store_true",
                             help="Pyang will not discard comments; \
                                   has effect if the output plugin can \
                                   handle comments."),
        optparse.make_option("--no-path-recurse",
                             dest="no_path_recurse",
                             action="store_true",
                             help="Do not recurse into directories in the \
                                   yang path."),
    ]
