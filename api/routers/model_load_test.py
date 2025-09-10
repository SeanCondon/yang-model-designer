# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0
import datetime
import json
import unittest
from fastapi.testclient import TestClient
from fastapi import HTTPException
from .model import router, update_model_mount, ApiContext


class ModelLoadTestCase(unittest.TestCase):

    def test_post_model_load_testdevice(self):
        update_model_mount("../deployment/helm/yang-model-designer/test-models")
        client = TestClient(router)
        try:
            response = client.post("/model/load?path=testdevice-1.0.x")
            self.assertEqual(response.status_code, 200)
            j = json.loads(response.content)
            api_ctx = ApiContext(**j)
            self.assertEqual(api_ctx.metadata.name, "testdevice")
            self.assertEqual(api_ctx.metadata.version, "1.0.x")
            self.assertEqual(api_ctx.metadata.artifactName, "testdevice-1.0.x")
            self.assertEqual(api_ctx.metadata.licenseName, "Apache-2.0")

            self.assertEqual(len(api_ctx.metadata.modules), 2)
            self.assertEqual(api_ctx.metadata.modules[0].name, "onf-test1")
            self.assertEqual(api_ctx.metadata.modules[0].revision, datetime.date(2018, 2, 20))
            self.assertEqual(api_ctx.metadata.modules[0].file, "onf-test1@2018-02-20.yang")

            self.assertEqual(api_ctx.metadata.modules[1].name, "onf-test1-extra")

            self.assertGreater(api_ctx.pyang_context_id, 0)

            unloadResponse = client.post("/model/unload?pyang_context_id=%d" % api_ctx.pyang_context_id)
            self.assertEqual(unloadResponse.status_code, 200)
            self.assertEqual(unloadResponse.json(), ["context removed %d" % api_ctx.pyang_context_id])


        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()

    def test_post_model_load_invalid(self):
        update_model_mount("./routers/test_utils")
        client = TestClient(router)
        try:
            client.post("/model/load?path=dummy-model-0.1.x")

        except HTTPException as err:
            self.assertEqual(err.status_code, 409)
            self.assertEqual(err.detail, "no modules listed in "
                                         "./routers/test_utils/dummy-model-0.1.x/yang/metadata.yaml. "
                                         "There must be at least 1")

        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()

    def test_post_model_load_nofile(self):
        update_model_mount("./routers/test_utils")
        client = TestClient(router)
        try:
            client.post("/model/load?path=dummy-model-0.2.x")

        except HTTPException as err:
            self.assertEqual(err.status_code, 409)
            self.assertEqual(err.detail, "module dummy-module has no 'file' field in "
                                         "./routers/test_utils/dummy-model-0.2.x/yang/metadata.yaml.")

        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()

    def test_post_model_load_missing_file(self):
        update_model_mount("./routers/test_utils")
        client = TestClient(router)
        try:
            client.post("/model/load?path=dummy-model-0.3.x")

        except HTTPException as err:
            self.assertEqual(err.status_code, 409)
            self.assertEqual(err.detail, "error dummy-module@2022-11-11: [Errno 2] No such file or directory: "
                                         "'./routers/test_utils/dummy-model-0.3.x/yang/dummy-module@2022-11-11'")

        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()


if __name__ == '__main__':
    unittest.main()
