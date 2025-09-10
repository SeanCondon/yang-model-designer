# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0

import unittest
from fastapi.testclient import TestClient

from main import app


class MainTestCase(unittest.TestCase):

    def test_read_main(self):
        client = TestClient(app)
        response = client.get("/openapi.json")
        self.assertEqual(response.status_code, 200)


if __name__ == '__main__':
    unittest.main()
