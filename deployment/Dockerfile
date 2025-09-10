# SPDX-FileCopyrightText: 2022-present Sean Condon
#
# SPDX-License-Identifier: Apache-2.0

FROM node:22-bullseye AS gui-build

COPY gui /code

WORKDIR /code

RUN npm install && npm run build


FROM python:3.13-alpine AS api

# 1. Set environment variables for Poetry
ENV POETRY_HOME="/opt/poetry" \
    POETRY_VIRTUALENVS_CREATE=false \
    PATH="/opt/poetry/bin:$PATH"

WORKDIR /code/api

# 2. Install system dependencies and Poetry
#    - 'build-base' is needed to compile packages like lxml (a pyang dependency) on Alpine
#    - 'curl' is used to download the installer
#    NOTE: apk packages are not pinned to specific versions due to the dynamic nature of Alpine repositories.
SHELL ["/bin/ash", "-oeux", "pipefail", "-c"]
RUN apk add --no-cache build-base curl py3-setuptools && \
    curl -sSL https://install.python-poetry.org | python3 -

# 3. Copy only the dependency files to leverage Docker cache
COPY api /code/api

# Create necessary directories
RUN poetry install && \
    mkdir -p /models /test-models

COPY --from=gui-build /code/build /code/gui/build/

CMD ["poetry", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "80"]
