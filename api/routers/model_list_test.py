# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0

import unittest
from fastapi.testclient import TestClient
from fastapi import HTTPException
from .model import router, update_model_mount


class ModelListTestCase(unittest.TestCase):

    def test_get_model_list_test_folder(self):
        update_model_mount("../deployment/helm/yang-model-designer/test-models")
        client = TestClient(router)
        try:
            response = client.get("/model/list")
            self.assertEqual(200, response.status_code)
            folders_list = response.json()["folders"]  # the order of the items can change
            self.assertCountEqual(["testdevice-1.0.x"], folders_list)

        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()

    def test_get_model_list_missing_folder(self):
        """Using default /models folder"""
        client = TestClient(router)
        try:
            client.get("/model/list")

        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual(err.detail, "directory not found /models")
        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()

    def test_get_model_list_invalid_folder(self):
        """Using folder that does not have models - returns empty folder"""
        update_model_mount("../deployment/helm/yang-model-designer/templates")

        client = TestClient(router)
        try:
            response = client.get("/model/list")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json(), {"folders": []})

        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()

    def test_get_model_list_give_filename(self):
        """Using filename instead of folder"""
        update_model_mount("../deployment/helm/yang-model-designer/Chart.yaml")

        client = TestClient(router)
        try:
            client.get("/model/list")

        except HTTPException as err:
            self.assertEqual(err.status_code, 404)
            self.assertEqual(err.detail, "is not a directory: [Errno 20] Not a directory: "
                                         "'../deployment/helm/yang-model-designer/Chart.yaml'")
        except BaseException as err:
            self.fail(err)
        finally:
            self.tearDown()


if __name__ == '__main__':
    unittest.main()
