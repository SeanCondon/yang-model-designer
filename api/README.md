<!--
SPDX-FileCopyrightText: 2022-present Sean Condon
SPDX-License-Identifier: Apache-2.0
-->

# ROC Yang Model Designer API (YMD)

This API is a Python FastAPI project that constitutes the back end of the YMD.

The project leverages [pyang](https://github.com/mbj4668/pyang) (as 
the canonical processing and validation tool for the YANG language), and
wraps a Web Server around it providing an OpenAPI driven REST API.

## Running the project locally
The API can be run in a Python VirtualEnv
```bash
poetry run uvicorn main:app --reload
```

This will run a server locally on port `8000`.

## OpenAPI spec
The Open API spec is generated dynamically from the Python code.
The code is tightly typed using the Pydantic library.

The OpenAPI spec is not saved in the project, but instead can be retrieved dynamically from the running project
at `/openapi.json`:

```bash
curl http://localhost:8000/openapi.json
```

## Redoc UI
The Redoc UI for accessing the API can be accessed through a browser at:
[http://localhost:8000/redoc](http://localhost:8000/redoc)

## Swagger UI
As an alternative to Redoc, the Swagger UI can be accessed through a browser at
[http://localhost:8000/docs](http://localhost:8000/docs)
