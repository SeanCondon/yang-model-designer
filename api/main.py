# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0

import tomli
import uvicorn as uvicorn
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from routers import model, module

with open("./pyproject.toml", "rb") as f:
    poetrydata = tomli.load(f)
    version = poetrydata["tool"]["poetry"]["version"]
    description = poetrydata["tool"]["poetry"]["description"]
    title = poetrydata["tool"]["poetry"]["name"]
    contact_name = poetrydata["tool"]["poetry"]["authors"][0]

tags_metadata = [
    {
        "name": "model",
        "description": "Operations on an individual model"
    },
    {
        "name": "module",
        "description": "Operations on statements in a module"
    }
]

origins = [
    "http://localhost:3000",
]

app = FastAPI(
    title=title,
    description=description,
    version=version,
    contact={
        "name": contact_name,
    },
    license_info={
        "name": "Apache 2.0",
        "url": "https://www.apache.org/licenses/LICENSE-2.0.html",
    },
    openapi_tags=tags_metadata
)
app.include_router(model.router)
app.include_router(module.router)

app.mount("/gui/", StaticFiles(directory="../gui/build", html=True, check_dir=True), name="gui")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def get_base():
    """
    Redirects to the /gui/
    """
    return RedirectResponse("./gui/")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
    # uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
