# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0
import json
import shutil
import unittest

import requests
from fastapi.testclient import TestClient
from fastapi import HTTPException

from .model import router as model_router, update_model_mount, startup_pyang, ApiContext
from .module import router as module_router
from .utils.pydantic_pyang import PydanticModSubmodStatement, PydanticStatement, PydanticPosition


class ModuleLoadTestCase(unittest.TestCase):
    pyang_context_id = 0
    model_client = requests.Session()

    @classmethod
    def setUpClass(cls):
        update_model_mount("./routers/test_utils")
        startup_pyang()
        model_client = TestClient(model_router)
        cls.model_client = model_client
        response = model_client.post("/model/load?path=dummy-model-0.4.x")
        if response.status_code != 200:
            raise AssertionError("load module returned %d" % response.status_code)
        j = json.loads(response.content)
        api_ctx = ApiContext(**j)
        cls.pyang_context_id = api_ctx.pyang_context_id
        if cls.pyang_context_id <= 0:
            raise AssertionError("pyang context should not be 0")

        cls.name = api_ctx.metadata.modules[0].name
        cls.revision = api_ctx.metadata.modules[0].revision

    @classmethod
    def tearDownClass(cls):
        unload_response = cls.model_client.post("/model/unload?pyang_context_id=%d" % cls.pyang_context_id)
        if unload_response.status_code != 200:
            raise AssertionError("response code from unload module is %d" % unload_response.status_code)
        cls.model_client = None
        cls.pyang_context_id = 0
        cls.name = ""
        cls.revision = ""
        shutil.copyfile("routers/test_utils/dummy-model-0.4.x/yang/dummy-module@2022-11-11.bak",
                        "routers/test_utils/dummy-model-0.4.x/yang/dummy-module@2022-11-11.yang")

    def test_module_get_module(self):
        try:
            module_client = TestClient(module_router)
            module_resp = module_client.get("/module/%s/%s?pyang_context_id=%d"
                                            % (self.name, self.revision, self.pyang_context_id))
            self.assertEqual(module_resp.status_code, 200)
            j = json.loads(module_resp.content)
            module_statement = PydanticModSubmodStatement(**j)

            self.assertEqual(module_statement.keyword, "module")
            self.assertEqual(module_statement.arg, "dummy-module")
            self.assertEqual(module_statement.isChanged, False)
            self.assertEqual(module_statement.hasError, "")
            self.assertEqual(module_statement.errorDetail, "")
            self.assertEqual(module_statement.pos.line, 5)
            self.assertEqual(module_statement.pos.ref, "./routers/test_utils/dummy-model-0.4.x/yang/dummy-module@2022"
                                                       "-11-11.yang")

            self.assertEqual(len(module_statement.substmts), 3)
            stmt0 = module_statement.substmts[0]
            self.assertEqual(stmt0.keyword, "namespace")
            self.assertEqual(stmt0.arg, "http://yang-model-designer/test/dummy-module")

            stmt1 = module_statement.substmts[1]
            self.assertEqual(stmt1.keyword, "prefix")
            self.assertEqual(stmt1.arg, "dm")

            stmt2 = module_statement.substmts[2]
            self.assertEqual(stmt2.keyword, "revision")
            self.assertEqual(stmt2.arg, "2022-11-11")

            self.assertEqual(len(stmt2.substmts), 1)
            stmt2a = stmt2.substmts[0]
            self.assertEqual(stmt2a.keyword, "description")
            self.assertEqual(stmt2a.arg, "Test case")
        finally:
            pass

    def test_module_get_module_invalid_ctx(self):
        try:
            module_client = TestClient(module_router)
            module_client.get("/module/%s/%s?pyang_context_id=%d"
                              % (self.name, self.revision, 123))
        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual("context not found 123", err.detail)
        finally:
            pass

    def test_module_get_module_invalid_revision(self):
        try:
            module_client = TestClient(module_router)
            module_client.get("/module/%s/%s?pyang_context_id=%d"
                              % (self.name, "fake", self.pyang_context_id))
        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual("module or revision not found dummy-module@fake for context %d" % self.pyang_context_id,
                             err.detail)
        finally:
            pass

    def test_module_get_module_invalid_module(self):
        try:
            module_client = TestClient(module_router)
            module_client.get("/module/%s/%s?pyang_context_id=%d"
                              % ("fake", self.revision, self.pyang_context_id))
        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual("module or revision not found fake@2022-11-11 for context %d" % self.pyang_context_id,
                             err.detail)
        finally:
            pass

    def test_module_get_yang(self):
        module_client = TestClient(module_router)
        module_resp = module_client.get("/module/%s/%s/yang?pyang_context_id=%d"
                                        % (self.name, self.revision, self.pyang_context_id))
        self.assertEqual(module_resp.status_code, 200)
        raw = module_resp.content.splitlines()
        self.assertEqual(len(raw), 9)
        self.assertEqual(b"module dummy-module {", (raw[0]))
        self.assertEqual(b"  namespace \"http://yang-model-designer/test/dummy-module\";", (raw[1]))
        self.assertEqual(b"  prefix dm;", (raw[2]))
        self.assertEqual(b"", (raw[3]))
        self.assertEqual(b"  revision 2022-11-11 {", (raw[4]))
        self.assertEqual(b"    description", (raw[5]))
        self.assertEqual(b"      \"Test case\";", (raw[6]))
        self.assertEqual(b"  }", (raw[7]))
        self.assertEqual(b"}", (raw[8]))

    def test_module_get_yang_invalid_ctx(self):
        try:
            module_client = TestClient(module_router)
            module_client.get("/module/%s/%s/yang?pyang_context_id=%d"
                              % (self.name, self.revision, 123))
        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual("pyang_context_id 123 not found", err.detail)
        finally:
            pass

    def test_module_get_yang_invalid_revision(self):
        try:
            module_client = TestClient(module_router)
            module_client.get("/module/%s/%s/yang?pyang_context_id=%d"
                              % (self.name, "fake", self.pyang_context_id))
        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual("module not found dummy-module fake", err.detail)
        finally:
            pass

    def test_module_get_yang_invalid_module(self):
        try:
            module_client = TestClient(module_router)
            module_client.get("/module/%s/%s/yang?pyang_context_id=%d"
                              % ("fake", self.revision, self.pyang_context_id))
        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual("module not found fake 2022-11-11", err.detail)
        finally:
            pass

    def test_module_post_yang(self):
        module_client = TestClient(module_router)
        module_resp = module_client.post("/module/%s/%s/yang?pyang_context_id=%d"
                                         % (self.name, self.revision, self.pyang_context_id))
        self.assertEqual(module_resp.status_code, 200)

    def test_module_post_replace(self):
        module_client = TestClient(module_router)
        replace_stmt = PydanticStatement.model_construct()
        replace_stmt.keyword = "description"
        replace_stmt.arg = "Test case replace"
        replace_stmt.isChanged = True
        replace_stmt.substmts = []
        replace_stmt.pos = PydanticPosition.model_construct()
        replace_stmt.pos.line = 6
        replace_stmt.pos.ref = "/routers/test_utils/dummy-model-0.4.x/yang/dummy-module@2022-11-11.yang"
        replace_json = replace_stmt.model_dump_json()

        module_resp = module_client.post(f"/module/{self.name}/{self.revision}/replace?pyang_context_id={self.pyang_context_id}&statement_path=^revision:2022-11-11^description",
                                         json=json.loads(replace_json))
        self.assertEqual(200, module_resp.status_code)
        self.assertEqual({'errors': []}, module_resp.json())

    def test_module_post_addstmt(self):
        module_client = TestClient(module_router)
        replace_stmt = PydanticStatement.model_construct()
        replace_stmt.keyword = "reference"
        replace_stmt.arg = "reference of revision"
        replace_stmt.isChanged = True
        replace_stmt.substmts = []
        replace_stmt.pos = PydanticPosition.model_construct()
        replace_stmt.pos.line = 9
        replace_stmt.pos.ref = "/routers/test_utils/dummy-model-0.4.x/yang/dummy-module@2022-11-11.yang"
        replace_json = replace_stmt.model_dump_json()

        module_resp = module_client.post(f"/module/{self.name}/{self.revision}/replace?pyang_context_id={self.pyang_context_id}&statement_path=^revision:2022-11-11^reference",
                                         json=json.loads(replace_json))
        self.assertEqual(200, module_resp.status_code)
        self.assertEqual({'errors': []}, module_resp.json())


if __name__ == '__main__':
    unittest.main()
